import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load public Firebase config to verify ID tokens via Firebase Auth REST endpoint (zero-IAM)
let firebaseWebApiKey = '';
try {
  const fbConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(fbConfigPath)) {
    const parsed = JSON.parse(fs.readFileSync(fbConfigPath, 'utf-8'));
    firebaseWebApiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
  }
} catch {
  firebaseWebApiKey = '';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Simple in-memory rate limiting per user/IP for AI endpoints
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

interface AuthenticatedRequest extends Request {
  verifiedUid?: string;
  verifiedEmail?: string;
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to use Brainlyst AI.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  if (!firebaseWebApiKey) {
    res.status(503).json({ error: 'Authentication provider is not configured on the server.' });
    return;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Your session has expired or is invalid. Please sign in again.' });
      return;
    }

    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = lookupData.users?.[0];
    if (!user?.localId) {
      res.status(401).json({ error: 'Unable to verify user identity.' });
      return;
    }

    req.verifiedUid = user.localId;
    req.verifiedEmail = user.email;
    next();
  } catch {
    res.status(502).json({ error: 'Could not verify authentication session. Please try again.' });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiReady = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ status: 'ok', aiConfigured: geminiReady });
  });

  app.post('/api/ai/insights', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.verifiedUid || req.ip || 'anon';
    if (!checkRateLimit(`insights:${uid}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many AI insight requests. Please wait a minute and retry.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in Settings > Secrets to enable Brainlyst AI Insights.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const payload = req.body as {
      studentContext?: Record<string, unknown>;
    };

    if (!payload?.studentContext || typeof payload.studentContext !== 'object') {
      res.status(400).json({ error: 'Missing student preparation context.' });
      return;
    }

    try {
      const prompt = `You are Brainlyst's NEET UG academic preparation analyst.
Analyze ONLY the student's real recorded preparation data below.
Rules:
1. Never invent scores, study hours, chapter weaknesses, or test dates that are not in the data.
2. Only label a chapter as weak if real practice accuracy or chapter-tagged test data shows low performance. If insufficient chapter data exists, state that clearly.
3. Distinguish between missing logs and confirmed lack of studying.
4. Suggest realistic backlog priorities using deadlines, priority, and estimated minutes.
5. Generate a practical next-day study plan (3 to 5 sessions) with exact Subject (Physics, Chemistry, Botany, or Zoology), chapterName, activityType (lecture, practice, or revision), suggestedMinutes (between 20 and 180), and a concrete reason grounded in their data.

Student data (JSON):
${JSON.stringify(payload.studentContext).slice(0, 14000)}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a precise, encouraging NEET UG academic advisor. Output structured JSON strictly grounded in provided records.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallAnalysis: { type: Type.STRING },
              subjectAnalysis: {
                type: Type.OBJECT,
                properties: {
                  Physics: { type: Type.STRING },
                  Chemistry: { type: Type.STRING },
                  Botany: { type: Type.STRING },
                  Zoology: { type: Type.STRING },
                },
                required: ['Physics', 'Chemistry', 'Botany', 'Zoology'],
              },
              weakAreas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    chapterName: { type: Type.STRING },
                    accuracy: { type: Type.NUMBER },
                    evidence: { type: Type.STRING },
                  },
                  required: ['subject', 'chapterName', 'accuracy', 'evidence'],
                },
              },
              consistencyAnalysis: { type: Type.STRING },
              backlogPriorities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    subject: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ['topic', 'subject', 'reason'],
                },
              },
              dailyPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    chapterName: { type: Type.STRING },
                    activityType: { type: Type.STRING },
                    suggestedMinutes: { type: Type.NUMBER },
                    reason: { type: Type.STRING },
                  },
                  required: ['subject', 'chapterName', 'activityType', 'suggestedMinutes', 'reason'],
                },
              },
            },
            required: [
              'overallAnalysis',
              'subjectAnalysis',
              'weakAreas',
              'consistencyAnalysis',
              'backlogPriorities',
              'dailyPlan',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({ insights: parsed });
    } catch (error) {
      console.error('AI insights error:', error);
      res.status(502).json({
        error: 'Failed to generate AI insights right now. Please try again in a moment.',
      });
    }
  });

  app.post('/api/ai/chat', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.verifiedUid || req.ip || 'anon';
    if (!checkRateLimit(`chat:${uid}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many tutor messages. Please wait a minute and retry.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in Settings > Secrets to enable the Brainlyst AI Tutor.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const body = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      academicLevel?: string;
    };

    const userMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!userMessage || userMessage.length > 4000) {
      res.status(400).json({ error: 'Please provide a valid question (1–4000 characters).' });
      return;
    }

    try {
      const level = typeof body.academicLevel === 'string' ? body.academicLevel : 'NEET UG aspirant';
      const historyLines = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${String(m.content).slice(0, 1200)}`)
            .join('\n')
        : '';

      const fullPrompt = historyLines
        ? `Previous conversation:\n${historyLines}\n\nStudent's current question:\n${userMessage}`
        : userMessage;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullPrompt,
        config: {
          systemInstruction: `You are Brainlyst AI Tutor, a clear, rigorous academic tutor for NEET UG Physics, Chemistry, Botany, and Zoology tailored for a ${level}.
- Provide accurate step-by-step explanations grounded in NCERT and NEET UG concepts.
- If generating practice MCQs, include 4 clear options, explain the correct concept, and clarify why distractors are wrong.
- Be transparent about any uncertainty and remind students that generated responses are study aids, not verified official answer keys.`,
        },
      });

      res.json({ reply: response.text ?? 'I could not formulate a response. Please try rephrasing.' });
    } catch (error) {
      console.error('AI chat error:', error);
      res.status(502).json({
        error: 'Unable to reach the AI Tutor right now. Please try again.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Brainlyst server running at http://localhost:${PORT}`);
  });
}

startServer();
