import React from 'react';
import { StyleSheet, ScrollView, View, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/context/AppContext';
import { format, isToday, parseISO, isBefore } from 'date-fns';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function DashboardScreen() {
  const { poinDanStreak, tugas, jadwal, pengeluaran } = useApp();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  // Tugas hari ini dan deadline mendekat
  const tugasHariIni = tugas.filter(t => {
    if (t.status === 'completed') return false;
    const deadline = parseISO(t.deadline);
    return isToday(deadline) || isBefore(deadline, new Date());
  });

  // Jadwal hari ini
  const hariIni = new Date().getDay();
  const jadwalHariIni = jadwal.filter(j => j.hari === hariIni);

  // Pengeluaran hari ini
  const pengeluaranHariIni = pengeluaran.filter(p => isToday(parseISO(p.tanggal)));
  const totalPengeluaranHariIni = pengeluaranHariIni.reduce((sum, p) => sum + p.jumlah, 0);

  // Status pembatasan jajan
  const pembatasanAktif = poinDanStreak.pembatasanJajan && 
    poinDanStreak.pembatasanJajanSampai && 
    isBefore(new Date(), parseISO(poinDanStreak.pembatasanJajanSampai));

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header dengan Poin dan Streak */}
        <View style={styles.header}>
          <View style={[styles.statCard, { backgroundColor: colors.background }]}>
            <ThemedText type="subtitle" style={styles.statLabel}>Poin</ThemedText>
            <ThemedText type="title" style={[styles.statValue, { color: colors.tint }]}>
              {poinDanStreak.poin}
            </ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.background }]}>
            <ThemedText type="subtitle" style={styles.statLabel}>Streak</ThemedText>
            <ThemedText type="title" style={[styles.statValue, { color: '#FF6B6B' }]}>
              {poinDanStreak.streak} 🔥
            </ThemedText>
          </View>
        </View>

        {/* Pembatasan Jajan */}
        {pembatasanAktif && (
          <View style={[styles.warningCard, { backgroundColor: '#FFE5E5', borderColor: '#FF6B6B' }]}>
            <ThemedText type="defaultSemiBold" style={{ color: '#FF6B6B', marginBottom: 4 }}>
              ⚠️ Pembatasan Jajan Aktif
            </ThemedText>
            <ThemedText style={{ color: '#FF6B6B', fontSize: 12 }}>
              Sampai {format(parseISO(poinDanStreak.pembatasanJajanSampai!), 'dd MMM yyyy HH:mm')}
            </ThemedText>
          </View>
        )}

        {/* Tugas Hari Ini */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">Tugas Hari Ini</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/tugas')}>
              <ThemedText style={{ color: colors.tint }}>Lihat Semua</ThemedText>
            </TouchableOpacity>
          </View>
          {tugasHariIni.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.background }]}>
              <ThemedText style={{ color: colors.icon }}>Tidak ada tugas hari ini 🎉</ThemedText>
            </View>
          ) : (
            tugasHariIni.slice(0, 3).map(t => {
              const deadline = parseISO(t.deadline);
              const isTerlambat = isBefore(deadline, new Date());
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.taskCard, { backgroundColor: colors.background }]}
                  onPress={() => router.push(`/(tabs)/tugas?edit=${t.id}`)}>
                  <View style={styles.taskHeader}>
                    <ThemedText type="defaultSemiBold">{t.judul}</ThemedText>
                    {isTerlambat && (
                      <View style={[styles.badge, { backgroundColor: '#FF6B6B' }]}>
                        <ThemedText style={{ color: '#FFF', fontSize: 10 }}>TERLAMBAT</ThemedText>
                      </View>
                    )}
                  </View>
                  <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                    {t.matkul} • Deadline: {format(deadline, 'dd MMM yyyy HH:mm')}
                  </ThemedText>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Jadwal Hari Ini */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">Jadwal Hari Ini</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/jadwal')}>
              <ThemedText style={{ color: colors.tint }}>Lihat Semua</ThemedText>
            </TouchableOpacity>
          </View>
          {jadwalHariIni.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.background }]}>
              <ThemedText style={{ color: colors.icon }}>Tidak ada jadwal hari ini</ThemedText>
            </View>
          ) : (
            jadwalHariIni.map(j => (
              <View key={j.id} style={[styles.scheduleCard, { backgroundColor: colors.background }]}>
                <View style={styles.scheduleTime}>
                  <ThemedText type="defaultSemiBold">{j.jamMulai}</ThemedText>
                  <ThemedText style={{ color: colors.icon }}>-</ThemedText>
                  <ThemedText type="defaultSemiBold">{j.jamSelesai}</ThemedText>
                </View>
                <View style={styles.scheduleInfo}>
                  <ThemedText type="defaultSemiBold">{j.namaMatkul}</ThemedText>
                  {j.ruangan && (
                    <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                      {j.ruangan}
                    </ThemedText>
                  )}
                </View>
              </View>
            ))
          )}
        </View>

        {/* Pengeluaran Hari Ini */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">Pengeluaran Hari Ini</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/pengeluaran')}>
              <ThemedText style={{ color: colors.tint }}>Lihat Semua</ThemedText>
            </TouchableOpacity>
          </View>
          <View style={[styles.expenseCard, { backgroundColor: colors.background }]}>
            <ThemedText type="title" style={{ color: '#FF6B6B' }}>
              Rp {totalPengeluaranHariIni.toLocaleString('id-ID')}
            </ThemedText>
            <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
              {pengeluaranHariIni.length} transaksi hari ini
            </ThemedText>
          </View>
        </View>

        {/* Statistik */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={{ marginBottom: 12 }}>Statistik</ThemedText>
          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: colors.background }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#4ECDC4' }}>
                {poinDanStreak.totalTugasTepatWaktu}
              </ThemedText>
              <ThemedText style={{ color: colors.icon, fontSize: 11 }}>Tepat Waktu</ThemedText>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.background }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#FF6B6B' }}>
                {poinDanStreak.totalTugasTerlambat}
              </ThemedText>
              <ThemedText style={{ color: colors.icon, fontSize: 11 }}>Terlambat</ThemedText>
            </View>
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    paddingTop: 20,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statLabel: {
    marginBottom: 8,
    fontSize: 14,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  warningCard: {
    margin: 16,
    marginTop: 0,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  section: {
    padding: 16,
    paddingTop: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyCard: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  taskCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  scheduleCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  scheduleTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 16,
    minWidth: 80,
  },
  scheduleInfo: {
    flex: 1,
  },
  expenseCard: {
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
});

