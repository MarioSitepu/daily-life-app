import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/context/AppContext';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { format, parseISO, startOfDay, isToday, isYesterday, subDays } from 'date-fns';

const KATEGORI = ['Makanan', 'Transport', 'Jajan', 'Belanja', 'Hiburan', 'Lainnya'];

export default function PengeluaranScreen() {
  const { pengeluaran, addPengeluaran, deletePengeluaran, poinDanStreak } = useApp();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    jumlah: '',
    kategori: 'Makanan',
    deskripsi: '',
    tanggal: new Date(),
  });

  const resetForm = () => {
    setFormData({
      jumlah: '',
      kategori: 'Makanan',
      deskripsi: '',
      tanggal: new Date(),
    });
  };

  const handleSave = () => {
    const jumlah = parseFloat(formData.jumlah);
    if (!formData.jumlah || isNaN(jumlah) || jumlah <= 0) {
      Alert.alert('Error', 'Jumlah pengeluaran harus diisi dengan angka yang valid');
      return;
    }

    // Check pembatasan jajan
    const pembatasanAktif = poinDanStreak.pembatasanJajan && 
      poinDanStreak.pembatasanJajanSampai && 
      new Date() < parseISO(poinDanStreak.pembatasanJajanSampai);

    if (pembatasanAktif && formData.kategori === 'Jajan') {
      Alert.alert(
        'Pembatasan Jajan Aktif! ⚠️',
        'Anda sedang dalam pembatasan jajan karena tugas terlambat. Pengeluaran jajan tidak dapat dicatat.',
        [{ text: 'OK' }]
      );
      return;
    }

    addPengeluaran({
      ...formData,
      jumlah,
      tanggal: formData.tanggal.toISOString(),
    });
    setModalVisible(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Hapus Pengeluaran',
      'Apakah Anda yakin ingin menghapus pengeluaran ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => deletePengeluaran(id) },
      ]
    );
  };

  // Group pengeluaran by tanggal
  const pengeluaranByDate = pengeluaran
    .sort((a, b) => parseISO(b.tanggal).getTime() - parseISO(a.tanggal).getTime())
    .reduce((acc, item) => {
      const dateKey = format(parseISO(item.tanggal), 'yyyy-MM-dd');
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(item);
      return acc;
    }, {} as Record<string, typeof pengeluaran>);

  const getDateLabel = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (isToday(date)) return 'Hari Ini';
    if (isYesterday(date)) return 'Kemarin';
    return format(date, 'dd MMMM yyyy');
  };

  // Total pengeluaran hari ini
  const pengeluaranHariIni = pengeluaran.filter(p => isToday(parseISO(p.tanggal)));
  const totalHariIni = pengeluaranHariIni.reduce((sum, p) => sum + p.jumlah, 0);

  // Total pengeluaran minggu ini
  const semingguLalu = subDays(new Date(), 7);
  const pengeluaranMingguIni = pengeluaran.filter(p => {
    const tanggal = parseISO(p.tanggal);
    return tanggal >= semingguLalu;
  });
  const totalMingguIni = pengeluaranMingguIni.reduce((sum, p) => sum + p.jumlah, 0);

  // Check pembatasan jajan
  const pembatasanAktif = poinDanStreak.pembatasanJajan && 
    poinDanStreak.pembatasanJajanSampai && 
    new Date() < parseISO(poinDanStreak.pembatasanJajanSampai);

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: colors.background }]}>
            <ThemedText style={{ color: colors.icon, fontSize: 12 }}>Hari Ini</ThemedText>
            <ThemedText type="title" style={{ color: '#FF6B6B', fontSize: 20 }}>
              Rp {totalHariIni.toLocaleString('id-ID')}
            </ThemedText>
            <ThemedText style={{ color: colors.icon, fontSize: 10 }}>
              {pengeluaranHariIni.length} transaksi
            </ThemedText>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.background }]}>
            <ThemedText style={{ color: colors.icon, fontSize: 12 }}>Minggu Ini</ThemedText>
            <ThemedText type="title" style={{ color: '#FF6B6B', fontSize: 20 }}>
              Rp {totalMingguIni.toLocaleString('id-ID')}
            </ThemedText>
            <ThemedText style={{ color: colors.icon, fontSize: 10 }}>
              {pengeluaranMingguIni.length} transaksi
            </ThemedText>
          </View>
        </View>

        {/* Pembatasan Jajan Warning */}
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

        {/* List Pengeluaran */}
        {Object.keys(pengeluaranByDate).length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.background }]}>
            <ThemedText style={{ color: colors.icon, textAlign: 'center' }}>
              Belum ada pengeluaran. Catat pengeluaran pertama Anda! 💰
            </ThemedText>
          </View>
        ) : (
          Object.entries(pengeluaranByDate).map(([dateKey, items]) => {
            const totalHari = items.reduce((sum, item) => sum + item.jumlah, 0);
            return (
              <View key={dateKey} style={styles.dateSection}>
                <View style={styles.dateHeader}>
                  <ThemedText type="defaultSemiBold">{getDateLabel(dateKey)}</ThemedText>
                  <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                    Rp {totalHari.toLocaleString('id-ID')}
                  </ThemedText>
                </View>
                {items.map(item => (
                  <View key={item.id} style={[styles.pengeluaranCard, { backgroundColor: colors.background }]}>
                    <View style={styles.pengeluaranInfo}>
                      <View style={styles.pengeluaranHeader}>
                        <ThemedText type="defaultSemiBold">{item.kategori}</ThemedText>
                        <ThemedText type="defaultSemiBold" style={{ color: '#FF6B6B' }}>
                          Rp {item.jumlah.toLocaleString('id-ID')}
                        </ThemedText>
                      </View>
                      {item.deskripsi && (
                        <ThemedText style={{ color: colors.icon, fontSize: 12, marginTop: 4 }}>
                          {item.deskripsi}
                        </ThemedText>
                      )}
                      <ThemedText style={{ color: colors.icon, fontSize: 11, marginTop: 2 }}>
                        {format(parseISO(item.tanggal), 'HH:mm')}
                      </ThemedText>
                    </View>
                    <TouchableOpacity
                      style={[styles.deleteButton, { backgroundColor: '#FF6B6B' }]}
                      onPress={() => handleDelete(item.id)}>
                      <ThemedText style={{ color: '#FFF', fontSize: 12 }}>Hapus</ThemedText>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            );
          })
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.tint }]}
        onPress={() => setModalVisible(true)}>
        <ThemedText style={{ color: '#FFF', fontSize: 24, fontWeight: 'bold' }}>+</ThemedText>
      </TouchableOpacity>

      {/* Modal Add Pengeluaran */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <ThemedText type="title" style={styles.modalTitle}>Tambah Pengeluaran</ThemedText>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Jumlah (Rp)"
              placeholderTextColor={colors.icon}
              keyboardType="numeric"
              value={formData.jumlah}
              onChangeText={(text) => setFormData({ ...formData, jumlah: text })}
            />

            <View style={styles.kategoriContainer}>
              <ThemedText style={styles.label}>Kategori</ThemedText>
              <View style={styles.kategoriGrid}>
                {KATEGORI.map(kat => (
                  <TouchableOpacity
                    key={kat}
                    style={[
                      styles.kategoriOption,
                      {
                        backgroundColor: formData.kategori === kat ? colors.tint : colors.background,
                        borderColor: colors.icon,
                      },
                    ]}
                    onPress={() => setFormData({ ...formData, kategori: kat })}>
                    <ThemedText
                      style={{
                        color: formData.kategori === kat ? '#FFF' : colors.text,
                        fontSize: 12,
                      }}>
                      {kat}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Deskripsi (opsional)"
              placeholderTextColor={colors.icon}
              value={formData.deskripsi}
              onChangeText={(text) => setFormData({ ...formData, deskripsi: text })}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.icon }]}
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}>
                <ThemedText style={{ color: '#FFF' }}>Batal</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.tint }]}
                onPress={handleSave}>
                <ThemedText style={{ color: '#FFF' }}>Simpan</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  warningCard: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  emptyCard: {
    padding: 32,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 50,
  },
  dateSection: {
    marginBottom: 24,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  pengeluaranCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  pengeluaranInfo: {
    flex: 1,
  },
  pengeluaranHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 12,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  modalTitle: {
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
  },
  kategoriContainer: {
    marginBottom: 12,
  },
  kategoriGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kategoriOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
});

