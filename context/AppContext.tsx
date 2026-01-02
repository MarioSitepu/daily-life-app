import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { JadwalMatkul, Tugas, Pengeluaran, PoinDanStreak, NotifikasiConfig } from '@/types';
import { format, addMinutes, isBefore, isAfter, parseISO, startOfDay, differenceInMinutes } from 'date-fns';
import * as Notifications from 'expo-notifications';

interface AppContextType {
  jadwal: JadwalMatkul[];
  tugas: Tugas[];
  pengeluaran: Pengeluaran[];
  poinDanStreak: PoinDanStreak;
  notifikasiConfig: NotifikasiConfig;
  
  // Jadwal actions
  addJadwal: (jadwal: Omit<JadwalMatkul, 'id' | 'createdAt'>) => void;
  updateJadwal: (id: string, jadwal: Partial<JadwalMatkul>) => void;
  deleteJadwal: (id: string) => void;
  
  // Tugas actions
  addTugas: (tugas: Omit<Tugas, 'id' | 'createdAt' | 'status' | 'tepatWaktu' | 'completedAt' | 'notifikasiTerakhir'>) => void;
  updateTugas: (id: string, tugas: Partial<Tugas>) => void;
  deleteTugas: (id: string) => void;
  completeTugas: (id: string, tepatWaktu: boolean) => void;
  
  // Pengeluaran actions
  addPengeluaran: (pengeluaran: Omit<Pengeluaran, 'id' | 'createdAt'>) => void;
  deletePengeluaran: (id: string) => void;
  
  // Poin & Streak actions
  updatePoinDanStreak: (updates: Partial<PoinDanStreak>) => void;
  checkStreak: () => void;
  
  // Notifikasi
  scheduleNotifications: () => void;
  updateNotifikasiConfig: (config: Partial<NotifikasiConfig>) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  JADWAL: '@mynewlife:jadwal',
  TUGAS: '@mynewlife:tugas',
  PENGELUARAN: '@mynewlife:pengeluaran',
  POIN_STREAK: '@mynewlife:poinStreak',
  NOTIFIKASI_CONFIG: '@mynewlife:notifikasiConfig',
};

// Konfigurasi notifikasi
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [jadwal, setJadwal] = useState<JadwalMatkul[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [pengeluaran, setPengeluaran] = useState<Pengeluaran[]>([]);
  const [poinDanStreak, setPoinDanStreak] = useState<PoinDanStreak>({
    poin: 0,
    streak: 0,
    streakTerakhir: new Date().toISOString(),
    totalTugasTepatWaktu: 0,
    totalTugasTerlambat: 0,
    pembatasanJajan: false,
    pembatasanJajanSampai: null,
    refleksiTerakhir: null,
  });
  const [notifikasiConfig, setNotifikasiConfig] = useState<NotifikasiConfig>({
    enabled: true,
    sebelumDeadline: [1440, 360, 60], // 1 hari, 6 jam, 1 jam sebelum deadline
    sebelumMatkul: [60, 15], // 1 jam, 15 menit sebelum matkul
  });

  // Load data dari AsyncStorage
  useEffect(() => {
    loadData();
  }, []);

  // Schedule notifikasi saat data berubah
  useEffect(() => {
    if (notifikasiConfig.enabled) {
      scheduleNotifications();
    }
  }, [jadwal, tugas, notifikasiConfig]);

  // Check streak setiap hari
  useEffect(() => {
    checkStreak();
    const interval = setInterval(checkStreak, 60 * 60 * 1000); // Check setiap jam
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [jadwalData, tugasData, pengeluaranData, poinData, notifData] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.JADWAL),
        AsyncStorage.getItem(STORAGE_KEYS.TUGAS),
        AsyncStorage.getItem(STORAGE_KEYS.PENGELUARAN),
        AsyncStorage.getItem(STORAGE_KEYS.POIN_STREAK),
        AsyncStorage.getItem(STORAGE_KEYS.NOTIFIKASI_CONFIG),
      ]);

      if (jadwalData) setJadwal(JSON.parse(jadwalData));
      if (tugasData) setTugas(JSON.parse(tugasData));
      if (pengeluaranData) setPengeluaran(JSON.parse(pengeluaranData));
      if (poinData) setPoinDanStreak(JSON.parse(poinData));
      if (notifData) setNotifikasiConfig(JSON.parse(notifData));
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const saveJadwal = async (newJadwal: JadwalMatkul[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.JADWAL, JSON.stringify(newJadwal));
      setJadwal(newJadwal);
    } catch (error) {
      console.error('Error saving jadwal:', error);
    }
  };

  const saveTugas = async (newTugas: Tugas[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TUGAS, JSON.stringify(newTugas));
      setTugas(newTugas);
    } catch (error) {
      console.error('Error saving tugas:', error);
    }
  };

  const savePengeluaran = async (newPengeluaran: Pengeluaran[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PENGELUARAN, JSON.stringify(newPengeluaran));
      setPengeluaran(newPengeluaran);
    } catch (error) {
      console.error('Error saving pengeluaran:', error);
    }
  };

  const savePoinDanStreak = async (newPoin: PoinDanStreak) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.POIN_STREAK, JSON.stringify(newPoin));
      setPoinDanStreak(newPoin);
    } catch (error) {
      console.error('Error saving poin dan streak:', error);
    }
  };

  const saveNotifikasiConfig = async (config: NotifikasiConfig) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIFIKASI_CONFIG, JSON.stringify(config));
      setNotifikasiConfig(config);
    } catch (error) {
      console.error('Error saving notifikasi config:', error);
    }
  };

  // Jadwal actions
  const addJadwal = (newJadwal: Omit<JadwalMatkul, 'id' | 'createdAt'>) => {
    const jadwalBaru: JadwalMatkul = {
      ...newJadwal,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    };
    saveJadwal([...jadwal, jadwalBaru]);
  };

  const updateJadwal = (id: string, updates: Partial<JadwalMatkul>) => {
    const updated = jadwal.map(j => j.id === id ? { ...j, ...updates } : j);
    saveJadwal(updated);
  };

  const deleteJadwal = (id: string) => {
    const filtered = jadwal.filter(j => j.id !== id);
    saveJadwal(filtered);
  };

  // Tugas actions
  const addTugas = (newTugas: Omit<Tugas, 'id' | 'createdAt' | 'status' | 'tepatWaktu' | 'completedAt' | 'notifikasiTerakhir'>) => {
    const tugasBaru: Tugas = {
      ...newTugas,
      id: Date.now().toString(),
      status: 'pending',
      tepatWaktu: null,
      completedAt: null,
      notifikasiTerakhir: null,
      createdAt: new Date().toISOString(),
    };
    saveTugas([...tugas, tugasBaru]);
  };

  const updateTugas = (id: string, updates: Partial<Tugas>) => {
    const updated = tugas.map(t => t.id === id ? { ...t, ...updates } : t);
    saveTugas(updated);
  };

  const deleteTugas = (id: string) => {
    const filtered = tugas.filter(t => t.id !== id);
    saveTugas(filtered);
  };

  const completeTugas = (id: string, tepatWaktu: boolean) => {
    const now = new Date().toISOString();
    const updated = tugas.map(t => {
      if (t.id === id) {
        const newPoin = tepatWaktu ? poinDanStreak.poin + 10 : poinDanStreak.poin - 5;
        const newTotalTepatWaktu = tepatWaktu 
          ? poinDanStreak.totalTugasTepatWaktu + 1 
          : poinDanStreak.totalTugasTepatWaktu;
        const newTotalTerlambat = tepatWaktu 
          ? poinDanStreak.totalTugasTerlambat 
          : poinDanStreak.totalTugasTerlambat + 1;

        // Update poin dan streak
        const updatedPoin = {
          ...poinDanStreak,
          poin: Math.max(0, newPoin),
          totalTugasTepatWaktu: newTotalTepatWaktu,
          totalTugasTerlambat: newTotalTerlambat,
        };

        // Jika terlambat, aktifkan pembatasan jajan untuk 1 hari
        if (!tepatWaktu) {
          const pembatasanSampai = addMinutes(new Date(), 24 * 60).toISOString();
          updatedPoin.pembatasanJajan = true;
          updatedPoin.pembatasanJajanSampai = pembatasanSampai;
        }

        savePoinDanStreak(updatedPoin);

        return {
          ...t,
          status: 'completed',
          tepatWaktu,
          completedAt: now,
        };
      }
      return t;
    });
    saveTugas(updated);
  };

  // Pengeluaran actions
  const addPengeluaran = (newPengeluaran: Omit<Pengeluaran, 'id' | 'createdAt'>) => {
    const pengeluaranBaru: Pengeluaran = {
      ...newPengeluaran,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    };
    savePengeluaran([...pengeluaran, pengeluaranBaru]);
  };

  const deletePengeluaran = (id: string) => {
    const filtered = pengeluaran.filter(p => p.id !== id);
    savePengeluaran(filtered);
  };

  // Poin & Streak actions
  const updatePoinDanStreak = (updates: Partial<PoinDanStreak>) => {
    const updated = { ...poinDanStreak, ...updates };
    savePoinDanStreak(updated);
  };

  const checkStreak = () => {
    const today = startOfDay(new Date());
    const lastStreak = parseISO(poinDanStreak.streakTerakhir);
    const lastStreakDay = startOfDay(lastStreak);
    const yesterday = startOfDay(addMinutes(today, -24 * 60));

    // Check jika ada tugas yang selesai hari ini atau kemarin
    const tugasSelesai = tugas.filter(t => {
      if (!t.completedAt) return false;
      const completedDay = startOfDay(parseISO(t.completedAt));
      return completedDay.getTime() === today.getTime() || completedDay.getTime() === yesterday.getTime();
    });

    if (tugasSelesai.length > 0 && lastStreakDay.getTime() === yesterday.getTime()) {
      // Lanjutkan streak
      const newStreak = poinDanStreak.streak + 1;
      updatePoinDanStreak({
        streak: newStreak,
        streakTerakhir: today.toISOString(),
      });
    } else if (tugasSelesai.length === 0 && lastStreakDay.getTime() < yesterday.getTime()) {
      // Reset streak jika tidak ada aktivitas
      updatePoinDanStreak({
        streak: 0,
        streakTerakhir: today.toISOString(),
      });
    }
  };

  // Notifikasi
  const scheduleNotifications = async () => {
    // Cancel semua notifikasi sebelumnya
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!notifikasiConfig.enabled) return;

    // Request permission
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;

    const now = new Date();

    // Schedule notifikasi untuk tugas
    tugas.forEach(t => {
      if (t.status === 'completed') return;
      
      const deadline = parseISO(t.deadline);
      notifikasiConfig.sebelumDeadline.forEach(menitSebelum => {
        const waktuNotifikasi = addMinutes(deadline, -menitSebelum);
        if (isAfter(waktuNotifikasi, now)) {
          Notifications.scheduleNotificationAsync({
            content: {
              title: '⏰ Deadline Tugas Mendekat!',
              body: `${t.judul} - ${t.matkul} deadline dalam ${menitSebelum} menit!`,
              sound: true,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: waktuNotifikasi,
          });
        }
      });
    });

    // Schedule notifikasi untuk jadwal matkul
    jadwal.forEach(j => {
      const hariIni = now.getDay();
      const hariMatkul = j.hari;
      
      // Hitung hari sampai matkul berikutnya
      let hariSampaiMatkul = hariMatkul - hariIni;
      if (hariSampaiMatkul < 0) hariSampaiMatkul += 7;
      if (hariSampaiMatkul === 0) {
        // Matkul hari ini, check jam
        const [jam, menit] = j.jamMulai.split(':').map(Number);
        const waktuMatkul = new Date(now);
        waktuMatkul.setHours(jam, menit, 0, 0);
        if (isBefore(waktuMatkul, now)) {
          hariSampaiMatkul = 7; // Matkul sudah lewat, jadwalkan untuk minggu depan
        }
      }

      const tanggalMatkul = addMinutes(now, hariSampaiMatkul * 24 * 60);
      const [jam, menit] = j.jamMulai.split(':').map(Number);
      tanggalMatkul.setHours(jam, menit, 0, 0);

      notifikasiConfig.sebelumMatkul.forEach(menitSebelum => {
        const waktuNotifikasi = addMinutes(tanggalMatkul, -menitSebelum);
        if (isAfter(waktuNotifikasi, now)) {
          Notifications.scheduleNotificationAsync({
            content: {
              title: '📚 Jadwal Matkul',
              body: `${j.namaMatkul} dimulai dalam ${menitSebelum} menit!`,
              sound: true,
            },
            trigger: waktuNotifikasi,
          });
        }
      });
    });
  };

  const updateNotifikasiConfig = (config: Partial<NotifikasiConfig>) => {
    const updated = { ...notifikasiConfig, ...config };
    saveNotifikasiConfig(updated);
  };

  return (
    <AppContext.Provider
      value={{
        jadwal,
        tugas,
        pengeluaran,
        poinDanStreak,
        notifikasiConfig,
        addJadwal,
        updateJadwal,
        deleteJadwal,
        addTugas,
        updateTugas,
        deleteTugas,
        completeTugas,
        addPengeluaran,
        deletePengeluaran,
        updatePoinDanStreak,
        checkStreak,
        scheduleNotifications,
        updateNotifikasiConfig,
      }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}

