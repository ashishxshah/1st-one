import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError, testConnection } from '../firebase';
import {
  AiInsightRecord,
  BacklogItem,
  ChapterProgress,
  CustomSyllabusTopic,
  DerivedNotification,
  MockTest,
  PracticeLog,
  StudySession,
  TodoTask,
  UpcomingTest,
  UserContactPII,
  UserNotificationState,
  UserProfile,
} from '../types/brainlyst';
import {
  DEFAULT_EXAM_CONFIG,
  DEFAULT_PREFERENCES,
  calculateNoBacklogStreak,
  deriveNotifications,
} from '../utils/calculations';
import { ToastContainer, ToastItem } from '../components/ui/ToastContainer';

function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function omitId<T extends object>(obj: T): Record<string, unknown> {
  const { id: _ignored, ...rest } = obj as Record<string, unknown>;
  return stripUndefined(rest);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

interface BrainlystContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  needsEmailVerification: boolean;
  isSandbox: boolean;
  loadingData: boolean;
  profile: UserProfile | null;
  contactPII: UserContactPII | null;
  mockTests: MockTest[];
  studySessions: StudySession[];
  todos: TodoTask[];
  backlogs: BacklogItem[];
  chapterProgress: Record<string, ChapterProgress>;
  customTopics: CustomSyllabusTopic[];
  practiceLogs: PracticeLog[];
  upcomingTests: UpcomingTest[];
  notificationStates: Record<string, UserNotificationState>;
  notifications: DerivedNotification[];
  aiInsights: AiInsightRecord | null;
  streakInfo: { currentStreak: number; longestStreak: number; overdueCount: number };

  // Auth & toast helpers
  showToast: (type: ToastItem['type'], message: string) => void;
  logout: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;

  // Profile & onboarding
  saveOnboarding: (updates: Partial<UserProfile>) => Promise<void>;
  updateProfileFields: (updates: Partial<UserProfile>, contactUpdates?: Partial<UserContactPII>) => Promise<void>;
  deleteAllUserData: () => Promise<void>;

  // CRUD
  addMockTest: (data: Omit<MockTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateMockTest: (id: string, data: Partial<Omit<MockTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteMockTest: (id: string) => Promise<void>;

  addStudySession: (data: Omit<StudySession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateStudySession: (id: string, data: Partial<Omit<StudySession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteStudySession: (id: string) => Promise<void>;

  addTodo: (data: Omit<TodoTask, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTodo: (id: string, data: Partial<Omit<TodoTask, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;

  addBacklog: (data: Omit<BacklogItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateBacklog: (id: string, data: Partial<Omit<BacklogItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteBacklog: (id: string) => Promise<void>;

  upsertChapterProgress: (chapterId: string, data: Partial<Omit<ChapterProgress, 'userId' | 'chapterId' | 'updatedAt'>>) => Promise<void>;

  addCustomTopic: (data: Omit<CustomSyllabusTopic, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCustomTopic: (id: string, data: Partial<Omit<CustomSyllabusTopic, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteCustomTopic: (id: string) => Promise<void>;

  addPracticeLog: (data: Omit<PracticeLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updatePracticeLog: (id: string, data: Partial<Omit<PracticeLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deletePracticeLog: (id: string) => Promise<void>;

  addUpcomingTest: (data: Omit<UpcomingTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateUpcomingTest: (id: string, data: Partial<Omit<UpcomingTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteUpcomingTest: (id: string) => Promise<void>;

  updateNotificationState: (notificationKey: string, state: { read: boolean; dismissed: boolean }) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  saveAiInsight: (insight: Omit<AiInsightRecord, 'id' | 'userId' | 'generatedAt'>) => Promise<void>;
}

const BrainlystContext = createContext<BrainlystContextValue | null>(null);

export const useBrainlyst = () => {
  const ctx = useContext(BrainlystContext);
  if (!ctx) throw new Error('useBrainlyst must be used within BrainlystProvider');
  return ctx;
};

export const BrainlystProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const autostartParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('autostart')
      : null;
  const isSandboxInitial = autostartParam === '1' || autostartParam === 'dashboard';

  const [authReady, setAuthReady] = useState(isSandboxInitial);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isSandbox, setIsSandbox] = useState(isSandboxInitial);
  const [loadingData, setLoadingData] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    if (!isSandboxInitial) return null;
    return {
      userId: 'sandbox-student',
      fullName: 'Aarav Sharma',
      academicLevel: 'Class 12',
      onboardingCompleted: autostartParam === 'dashboard',
      examGoalType: 'neet',
      targetScore: 660,
      expectedYear: 2027,
      examDate: '2027-05-03',
      targetInstitution: 'AIIMS Delhi',
      avatarColor: '#A78BFA',
      examConfig: DEFAULT_EXAM_CONFIG,
      preferences: DEFAULT_PREFERENCES,
      longestNoBacklogStreak: 0,
    };
  });
  const [contactPII, setContactPII] = useState<UserContactPII | null>(() =>
    isSandboxInitial ? { userId: 'sandbox-student', email: 'preview@brainlyst.local' } : null
  );
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [todos, setTodos] = useState<TodoTask[]>([]);
  const [backlogs, setBacklogs] = useState<BacklogItem[]>([]);
  const [chapterProgress, setChapterProgress] = useState<Record<string, ChapterProgress>>({});
  const [customTopics, setCustomTopics] = useState<CustomSyllabusTopic[]>([]);
  const [practiceLogs, setPracticeLogs] = useState<PracticeLog[]>([]);
  const [upcomingTests, setUpcomingTests] = useState<UpcomingTest[]>([]);
  const [notificationStates, setNotificationStates] = useState<Record<string, UserNotificationState>>({});
  const [aiInsights, setAiInsights] = useState<AiInsightRecord | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = makeId();
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme sync with <html>
  useEffect(() => {
    const theme = profile?.preferences?.theme ?? 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile?.preferences?.theme]);

  // Startup Firestore connectivity check
  useEffect(() => {
    if (!isSandbox) {
      testConnection();
    }
  }, [isSandbox]);

  const loadUserWorkspace = useCallback(async (user: User) => {
    const uid = user.uid;
    setLoadingData(true);
    try {
      const profileRef = doc(db, 'users', uid);
      let profileSnap;
      try {
        profileSnap = await getDoc(profileRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!profileSnap.exists()) {
        const defaultName =
          user.displayName?.trim() ||
          (user.email ? user.email.split('@')[0] : '') ||
          (user.phoneNumber ? 'NEET Aspirant' : 'Student');
        const initialProfile: UserProfile = {
          userId: uid,
          fullName: defaultName.slice(0, 100),
          onboardingCompleted: false,
          examGoalType: 'undecided',
          avatarColor: '#A78BFA',
          examConfig: DEFAULT_EXAM_CONFIG,
          preferences: DEFAULT_PREFERENCES,
          longestNoBacklogStreak: 0,
        };
        try {
          await setDoc(profileRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
            userId: uid,
            email: user.email || '',
            phone: user.phoneNumber || '',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        }
        setProfile(initialProfile);
        setContactPII({
          userId: uid,
          email: user.email || '',
          phone: user.phoneNumber || '',
        });
        setMockTests([]);
        setStudySessions([]);
        setTodos([]);
        setBacklogs([]);
        setChapterProgress({});
        setCustomTopics([]);
        setPracticeLogs([]);
        setUpcomingTests([]);
        setNotificationStates({});
        setAiInsights(null);
        return;
      }

      const loadedProfile = profileSnap.data() as UserProfile;
      setProfile({
        ...loadedProfile,
        examConfig: { ...DEFAULT_EXAM_CONFIG, ...(loadedProfile.examConfig || {}) },
        preferences: { ...DEFAULT_PREFERENCES, ...(loadedProfile.preferences || {}) },
      });

      const fetchSub = async <T,>(subName: string, max = 250): Promise<Array<T & { id: string }>> => {
        const path = `users/${uid}/${subName}`;
        try {
          const snap = await getDocs(query(collection(db, path), limit(max)));
          return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      };

      const [
        contactSnap,
        mocks,
        sessions,
        todoList,
        backlogList,
        progressList,
        customList,
        practiceList,
        upcomingList,
        notifList,
        insightsList,
      ] = await Promise.all([
        getDoc(doc(db, 'users', uid, 'private', 'contact')).catch((err) =>
          handleFirestoreError(err, OperationType.GET, `users/${uid}/private/contact`)
        ),
        fetchSub<Omit<MockTest, 'id'>>('mockTests'),
        fetchSub<Omit<StudySession, 'id'>>('studySessions'),
        fetchSub<Omit<TodoTask, 'id'>>('todos'),
        fetchSub<Omit<BacklogItem, 'id'>>('backlogs'),
        fetchSub<ChapterProgress>('chapterProgress'),
        fetchSub<Omit<CustomSyllabusTopic, 'id'>>('customTopics'),
        fetchSub<Omit<PracticeLog, 'id'>>('practiceLogs'),
        fetchSub<Omit<UpcomingTest, 'id'>>('upcomingTests'),
        fetchSub<UserNotificationState>('notificationStates'),
        fetchSub<AiInsightRecord>('aiInsights', 5),
      ]);

      if (contactSnap.exists()) {
        setContactPII(contactSnap.data() as UserContactPII);
      } else {
        setContactPII({ userId: uid, email: user.email || '', phone: user.phoneNumber || '' });
      }

      setMockTests(mocks);
      setStudySessions(sessions);
      setTodos(todoList);
      setBacklogs(backlogList);

      const progMap: Record<string, ChapterProgress> = {};
      for (const item of progressList) {
        progMap[item.chapterId || item.id] = item;
      }
      setChapterProgress(progMap);
      setCustomTopics(customList);
      setPracticeLogs(practiceList);
      setUpcomingTests(upcomingList);

      const notifMap: Record<string, UserNotificationState> = {};
      for (const item of notifList) {
        notifMap[item.notificationKey || item.id] = item;
      }
      setNotificationStates(notifMap);

      if (insightsList.length > 0) {
        setAiInsights(insightsList[0]);
      } else {
        setAiInsights(null);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isSandboxInitial) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setContactPII(null);
        setMockTests([]);
        setStudySessions([]);
        setTodos([]);
        setBacklogs([]);
        setChapterProgress({});
        setCustomTopics([]);
        setPracticeLogs([]);
        setUpcomingTests([]);
        setNotificationStates({});
        setAiInsights(null);
        setAuthReady(true);
        return;
      }

      const verified = user.emailVerified || Boolean(user.phoneNumber);
      if (verified) {
        await loadUserWorkspace(user);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [isSandboxInitial, loadUserWorkspace]);

  const needsEmailVerification = Boolean(
    !isSandbox && firebaseUser && !firebaseUser.emailVerified && !firebaseUser.phoneNumber
  );

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setFirebaseUser(updated);
    if (updated.emailVerified || updated.phoneNumber) {
      await loadUserWorkspace(updated);
    }
  }, [loadUserWorkspace]);

  const logout = useCallback(async () => {
    if (isSandbox) {
      setIsSandbox(false);
      setProfile(null);
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    await signOut(auth);
    showToast('info', 'Signed out of Brainlyst.');
  }, [isSandbox, showToast]);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const uid = isSandbox ? 'sandbox-student' : firebaseUser?.uid;

  const saveOnboarding = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!profile || !uid) return;
      const merged: UserProfile = {
        ...profile,
        ...updates,
        onboardingCompleted: true,
        examConfig: updates.examConfig ?? profile.examConfig ?? DEFAULT_EXAM_CONFIG,
        preferences: updates.preferences ?? profile.preferences ?? DEFAULT_PREFERENCES,
      };
      if (!isSandbox) {
        const path = `users/${uid}`;
        const payload = stripUndefined({
          fullName: merged.fullName,
          academicLevel: merged.academicLevel,
          otherAcademicLevel: merged.otherAcademicLevel,
          academicBoard: merged.academicBoard,
          onboardingCompleted: true,
          examGoalType: merged.examGoalType,
          targetScore: merged.targetScore,
          targetPercentage: merged.targetPercentage,
          expectedYear: merged.expectedYear,
          examDate: merged.examDate,
          targetInstitution: merged.targetInstitution,
          customGoal: merged.customGoal,
          examConfig: merged.examConfig,
          updatedAt: serverTimestamp(),
        });
        try {
          await updateDoc(doc(db, 'users', uid), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setProfile(merged);
      showToast('success', 'Your Brainlyst workspace is ready.');
    },
    [isSandbox, profile, showToast, uid]
  );

  const updateProfileFields = useCallback(
    async (updates: Partial<UserProfile>, contactUpdates?: Partial<UserContactPII>) => {
      if (!profile || !uid) return;
      const merged: UserProfile = {
        ...profile,
        ...updates,
        examConfig: updates.examConfig ? { ...profile.examConfig, ...updates.examConfig } : profile.examConfig,
        preferences: updates.preferences ? { ...profile.preferences, ...updates.preferences } : profile.preferences,
      };

      if (!isSandbox) {
        const path = `users/${uid}`;
        try {
          // Determine which rule branch matches cleanly
          if (updates.preferences && Object.keys(updates).length === 1) {
            await updateDoc(doc(db, 'users', uid), {
              preferences: merged.preferences,
              updatedAt: serverTimestamp(),
            });
          } else if (
            updates.examGoalType !== undefined ||
            updates.targetScore !== undefined ||
            updates.targetPercentage !== undefined ||
            updates.expectedYear !== undefined ||
            updates.examDate !== undefined ||
            updates.targetInstitution !== undefined ||
            updates.customGoal !== undefined ||
            updates.examConfig !== undefined
          ) {
            await updateDoc(
              doc(db, 'users', uid),
              stripUndefined({
                fullName: merged.fullName,
                academicLevel: merged.academicLevel,
                otherAcademicLevel: merged.otherAcademicLevel,
                academicBoard: merged.academicBoard,
                onboardingCompleted: merged.onboardingCompleted,
                examGoalType: merged.examGoalType,
                targetScore: merged.targetScore,
                targetPercentage: merged.targetPercentage,
                expectedYear: merged.expectedYear,
                examDate: merged.examDate,
                targetInstitution: merged.targetInstitution,
                customGoal: merged.customGoal,
                examConfig: merged.examConfig,
                updatedAt: serverTimestamp(),
              })
            );
          } else {
            await updateDoc(
              doc(db, 'users', uid),
              stripUndefined({
                fullName: merged.fullName,
                academicLevel: merged.academicLevel,
                otherAcademicLevel: merged.otherAcademicLevel,
                academicBoard: merged.academicBoard,
                avatarColor: merged.avatarColor,
                updatedAt: serverTimestamp(),
              })
            );
          }

          if (contactUpdates) {
            const piiPath = `users/${uid}/private/contact`;
            const nextContact: UserContactPII = {
              userId: uid,
              email: contactUpdates.email ?? contactPII?.email ?? '',
              phone: contactUpdates.phone ?? contactPII?.phone ?? '',
            };
            await setDoc(doc(db, piiPath), {
              ...nextContact,
              updatedAt: serverTimestamp(),
            });
            setContactPII(nextContact);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else if (contactUpdates) {
        setContactPII((prev) => ({
          userId: 'sandbox-student',
          email: contactUpdates.email ?? prev?.email ?? '',
          phone: contactUpdates.phone ?? prev?.phone ?? '',
        }));
      }

      setProfile(merged);
      showToast('success', 'Settings saved.');
    },
    [contactPII, isSandbox, profile, showToast, uid]
  );

  const deleteAllUserData = useCallback(async () => {
    if (!uid) return;
    if (isSandbox) {
      setIsSandbox(false);
      setProfile(null);
      return;
    }
    const subcollections = [
      'mockTests',
      'studySessions',
      'todos',
      'backlogs',
      'chapterProgress',
      'customTopics',
      'practiceLogs',
      'upcomingTests',
      'notificationStates',
      'aiInsights',
      'private',
    ];
    try {
      for (const sub of subcollections) {
        const snap = await getDocs(collection(db, `users/${uid}/${sub}`));
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        if (snap.docs.length > 0) await batch.commit();
      }
      await deleteDoc(doc(db, 'users', uid));
      await signOut(auth);
      showToast('info', 'Your Brainlyst data has been deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  }, [isSandbox, showToast, uid]);

  // MOCK TESTS
  const addMockTest = useCallback(
    async (data: Omit<MockTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: MockTest = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/mockTests/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setMockTests((prev) => [...prev, record]);
      showToast('success', `Saved mock test "${data.name}".`);
    },
    [isSandbox, showToast, uid]
  );

  const updateMockTest = useCallback(
    async (id: string, data: Partial<Omit<MockTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/mockTests/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setMockTests((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
      showToast('success', 'Mock test updated.');
    },
    [isSandbox, showToast, uid]
  );

  const deleteMockTest = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/mockTests/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setMockTests((prev) => prev.filter((t) => t.id !== id));
      showToast('info', 'Mock test deleted.');
    },
    [isSandbox, showToast, uid]
  );

  // STUDY SESSIONS
  const addStudySession = useCallback(
    async (data: Omit<StudySession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: StudySession = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/studySessions/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setStudySessions((prev) => [record, ...prev]);
      showToast('success', `Logged ${data.durationMinutes}m of ${data.subject}.`);
    },
    [isSandbox, showToast, uid]
  );

  const updateStudySession = useCallback(
    async (id: string, data: Partial<Omit<StudySession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/studySessions/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setStudySessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      showToast('success', 'Study session updated.');
    },
    [isSandbox, showToast, uid]
  );

  const deleteStudySession = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/studySessions/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setStudySessions((prev) => prev.filter((s) => s.id !== id));
      showToast('info', 'Study session deleted.');
    },
    [isSandbox, showToast, uid]
  );

  // TODOS
  const addTodo = useCallback(
    async (data: Omit<TodoTask, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: TodoTask = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/todos/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setTodos((prev) => [record, ...prev]);
      showToast('success', 'Task added.');
    },
    [isSandbox, showToast, uid]
  );

  const updateTodo = useCallback(
    async (id: string, data: Partial<Omit<TodoTask, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/todos/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    },
    [isSandbox, uid]
  );

  const deleteTodo = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/todos/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setTodos((prev) => prev.filter((t) => t.id !== id));
      showToast('info', 'Task deleted.');
    },
    [isSandbox, showToast, uid]
  );

  // BACKLOGS
  const syncLongestStreak = useCallback(
    async (nextBacklogs: BacklogItem[]) => {
      if (!uid || !profile) return;
      const info = calculateNoBacklogStreak(nextBacklogs, profile.longestNoBacklogStreak || 0);
      if (info.longestStreak > (profile.longestNoBacklogStreak || 0)) {
        setProfile((prev) => (prev ? { ...prev, longestNoBacklogStreak: info.longestStreak } : prev));
        if (!isSandbox) {
          try {
            await updateDoc(doc(db, 'users', uid), {
              longestNoBacklogStreak: info.longestStreak,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-critical streak cache update
          }
        }
      }
    },
    [isSandbox, profile, uid]
  );

  const addBacklog = useCallback(
    async (data: Omit<BacklogItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: BacklogItem = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/backlogs/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      const next = [record, ...backlogs];
      setBacklogs(next);
      syncLongestStreak(next);
      showToast('success', 'Backlog item added.');
    },
    [backlogs, isSandbox, showToast, syncLongestStreak, uid]
  );

  const updateBacklog = useCallback(
    async (id: string, data: Partial<Omit<BacklogItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/backlogs/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      const next = backlogs.map((b) => (b.id === id ? { ...b, ...data } : b));
      setBacklogs(next);
      syncLongestStreak(next);
      if (data.status === 'completed') {
        showToast('success', 'Backlog item marked completed.');
      }
    },
    [backlogs, isSandbox, showToast, syncLongestStreak, uid]
  );

  const deleteBacklog = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/backlogs/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      const next = backlogs.filter((b) => b.id !== id);
      setBacklogs(next);
      showToast('info', 'Backlog item deleted.');
    },
    [backlogs, isSandbox, showToast, uid]
  );

  // CHAPTER PROGRESS
  const upsertChapterProgress = useCallback(
    async (
      chapterId: string,
      data: Partial<Omit<ChapterProgress, 'userId' | 'chapterId' | 'updatedAt'>>
    ) => {
      if (!uid) return;
      const existing = chapterProgress[chapterId];
      const merged: ChapterProgress = {
        userId: uid,
        chapterId,
        status: data.status ?? existing?.status ?? 'not_started',
        notes: data.notes !== undefined ? data.notes : existing?.notes ?? '',
        revisionCount: data.revisionCount ?? existing?.revisionCount ?? 0,
        lastRevisedAt: data.lastRevisedAt ?? existing?.lastRevisedAt,
        revisionDates: data.revisionDates ?? existing?.revisionDates ?? [],
      };
      if (!isSandbox) {
        const path = `users/${uid}/chapterProgress/${chapterId}`;
        try {
          await setDoc(doc(db, path), {
            ...stripUndefined(merged),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
      setChapterProgress((prev) => ({ ...prev, [chapterId]: merged }));
    },
    [chapterProgress, isSandbox, uid]
  );

  // CUSTOM SYLLABUS TOPICS
  const addCustomTopic = useCallback(
    async (data: Omit<CustomSyllabusTopic, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: CustomSyllabusTopic = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/customTopics/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setCustomTopics((prev) => [...prev, record]);
      showToast('success', 'Custom topic added.');
    },
    [isSandbox, showToast, uid]
  );

  const updateCustomTopic = useCallback(
    async (id: string, data: Partial<Omit<CustomSyllabusTopic, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/customTopics/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setCustomTopics((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    },
    [isSandbox, uid]
  );

  const deleteCustomTopic = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/customTopics/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setCustomTopics((prev) => prev.filter((t) => t.id !== id));
      showToast('info', 'Custom topic deleted.');
    },
    [isSandbox, showToast, uid]
  );

  // PRACTICE LOGS
  const addPracticeLog = useCallback(
    async (data: Omit<PracticeLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: PracticeLog = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/practiceLogs/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setPracticeLogs((prev) => [record, ...prev]);
      showToast('success', `Logged ${data.totalQuestions} practice questions.`);
    },
    [isSandbox, showToast, uid]
  );

  const updatePracticeLog = useCallback(
    async (id: string, data: Partial<Omit<PracticeLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/practiceLogs/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setPracticeLogs((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
      showToast('success', 'Practice log updated.');
    },
    [isSandbox, showToast, uid]
  );

  const deletePracticeLog = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/practiceLogs/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setPracticeLogs((prev) => prev.filter((p) => p.id !== id));
      showToast('info', 'Practice log deleted.');
    },
    [isSandbox, showToast, uid]
  );

  // UPCOMING TESTS
  const addUpcomingTest = useCallback(
    async (data: Omit<UpcomingTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = makeId();
      const record: UpcomingTest = { id, userId: uid, ...data };
      if (!isSandbox) {
        const path = `users/${uid}/upcomingTests/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setUpcomingTests((prev) => [...prev, record]);
      showToast('success', `Scheduled "${data.name}".`);
    },
    [isSandbox, showToast, uid]
  );

  const updateUpcomingTest = useCallback(
    async (id: string, data: Partial<Omit<UpcomingTest, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/upcomingTests/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...stripUndefined(data),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setUpcomingTests((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    },
    [isSandbox, uid]
  );

  const deleteUpcomingTest = useCallback(
    async (id: string) => {
      if (!uid) return;
      if (!isSandbox) {
        const path = `users/${uid}/upcomingTests/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setUpcomingTests((prev) => prev.filter((t) => t.id !== id));
      showToast('info', 'Upcoming test removed.');
    },
    [isSandbox, showToast, uid]
  );

  // NOTIFICATIONS
  const notifications = useMemo(
    () =>
      deriveNotifications({
        todos,
        backlogs,
        upcomingTests,
        states: notificationStates,
        preferences: profile?.preferences ?? DEFAULT_PREFERENCES,
      }),
    [backlogs, notificationStates, profile?.preferences, todos, upcomingTests]
  );

  const updateNotificationState = useCallback(
    async (notificationKey: string, state: { read: boolean; dismissed: boolean }) => {
      if (!uid) return;
      const safeKey = notificationKey.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
      const record: UserNotificationState = {
        notificationKey: safeKey,
        userId: uid,
        read: state.read,
        dismissed: state.dismissed,
      };
      if (!isSandbox) {
        const path = `users/${uid}/notificationStates/${safeKey}`;
        try {
          await setDoc(doc(db, path), {
            ...record,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
      setNotificationStates((prev) => ({ ...prev, [safeKey]: record }));
    },
    [isSandbox, uid]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(
      unread.map((n) => updateNotificationState(n.key, { read: true, dismissed: false }))
    );
  }, [notifications, updateNotificationState]);

  const saveAiInsight = useCallback(
    async (insight: Omit<AiInsightRecord, 'id' | 'userId' | 'generatedAt'>) => {
      if (!uid) return;
      const record: AiInsightRecord = {
        id: 'latest',
        userId: uid,
        ...insight,
      };
      if (!isSandbox) {
        const path = `users/${uid}/aiInsights/latest`;
        try {
          await setDoc(doc(db, path), {
            ...omitId(record),
            generatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
      setAiInsights(record);
    },
    [isSandbox, uid]
  );

  const streakInfo = useMemo(
    () => calculateNoBacklogStreak(backlogs, profile?.longestNoBacklogStreak || 0),
    [backlogs, profile?.longestNoBacklogStreak]
  );

  return (
    <BrainlystContext.Provider
      value={{
        authReady,
        firebaseUser,
        needsEmailVerification,
        isSandbox,
        loadingData,
        profile,
        contactPII,
        mockTests,
        studySessions,
        todos,
        backlogs,
        chapterProgress,
        customTopics,
        practiceLogs,
        upcomingTests,
        notificationStates,
        notifications,
        aiInsights,
        streakInfo,
        showToast,
        logout,
        refreshAuthUser,
        getIdToken,
        saveOnboarding,
        updateProfileFields,
        deleteAllUserData,
        addMockTest,
        updateMockTest,
        deleteMockTest,
        addStudySession,
        updateStudySession,
        deleteStudySession,
        addTodo,
        updateTodo,
        deleteTodo,
        addBacklog,
        updateBacklog,
        deleteBacklog,
        upsertChapterProgress,
        addCustomTopic,
        updateCustomTopic,
        deleteCustomTopic,
        addPracticeLog,
        updatePracticeLog,
        deletePracticeLog,
        addUpcomingTest,
        updateUpcomingTest,
        deleteUpcomingTest,
        updateNotificationState,
        markAllNotificationsRead,
        saveAiInsight,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </BrainlystContext.Provider>
  );
};
