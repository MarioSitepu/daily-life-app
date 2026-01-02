import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/context/AppContext';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { format, parseISO, isBefore, isAfter } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function TugasScreen() {
  const { tugas, addTugas, updateTugas, deleteTugas, completeTugas, jadwal } = useApp();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const [modalVisible, setModalVisible] = useState(false);
  const [completeModalVisible, setCompleteModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [formData, setFormData] = useState({
    judul: '',
    matkul: '',
    deadline: new Date(),
    waktuPersiapan: 60,
  });

  const resetForm = () => {
    setFormData({
      judul: '',
      matkul: '',
      deadline: new Date(),
      waktuPersiapan: 60,
    });
    setEditingId(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item: typeof tugas[0]) => {
    setFormData({
      judul: item.judul,
      matkul: item.matkul,
      deadline: parseISO(item.deadline),
      waktuPersiapan: item.waktuPersiapan,
    });
    setEditingId(item.id);
    setModalVisible(true);
  };

  const openCompleteModal = (id: string) => {
    setCompletingId(id);
    setCompleteModalVisible(true);
  };

  const handleSave = () => {
    if (!formData.judul.trim()) {
      Alert.alert('Error', 'Judul tugas harus diisi');
      return;
    }
    if (!formData.matkul.trim()) {
      Alert.alert('Error', 'Mata kuliah harus diisi');
      return;
    }

    if (editingId) {
      updateTugas(editingId, {
        ...formData,
        deadline: formData.deadline.toISOString(),
      });
    } else {
      addTugas({
        ...formData,
        deadline: formData.deadline.toISOString(),
      });
    }
    setModalVisible(false);
    resetForm();
  };

  const handleComplete = (tepatWaktu: boolean) => {
    if (completingId) {
      completeTugas(completingId, tepatWaktu);
      setCompleteModalVisible(false);
      setCompletingId(null);
      
      if (!tepatWaktu) {
        Alert.alert(
          'Terlambat! 😔',
          'Tugas Anda terlambat. Pembatasan jajan diaktifkan selama 1 hari. Gunakan waktu ini untuk refleksi.',
          [
            {
              text: 'Refleksi',
              onPress: () => {
                // Bisa navigasi ke halaman refleksi nanti
                Alert.alert(
                  'Refleksi',
                  'Apa yang menyebabkan keterlambatan? Bagaimana cara mencegahnya di masa depan?',
                  [{ text: 'OK' }]
                );
              },
            },
            { text: 'OK' },
          ]
        );
      }
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Hapus Tugas',
      'Apakah Anda yakin ingin menghapus tugas ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => deleteTugas(id) },
      ]
    );
  };

  // Sort tugas: pending dulu, lalu by deadline
  const sortedTugas = [...tugas].sort((a, b) => {
    if (a.status === 'completed' && b.status !== 'completed') return 1;
    if (a.status !== 'completed' && b.status === 'completed') return -1;
    return parseISO(a.deadline).getTime() - parseISO(b.deadline).getTime();
  });

  // Get unique matkul dari jadwal untuk autocomplete
  const matkulList = Array.from(new Set(jadwal.map(j => j.namaMatkul)));

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {sortedTugas.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.background }]}>
            <ThemedText style={{ color: colors.icon, textAlign: 'center' }}>
              Belum ada tugas. Tambahkan tugas pertama Anda! 📝
            </ThemedText>
          </View>
        ) : (
          sortedTugas.map(item => {
            const deadline = parseISO(item.deadline);
            const isTerlambat = isBefore(deadline, new Date()) && item.status !== 'completed';
            const isMendekat = isAfter(deadline, new Date()) && 
              deadline.getTime() - new Date().getTime() < 24 * 60 * 60 * 1000;

            return (
              <View key={item.id} style={[styles.tugasCard, { backgroundColor: colors.background }]}>
                <View style={styles.tugasHeader}>
                  <View style={styles.tugasInfo}>
                    <ThemedText type="defaultSemiBold" style={styles.tugasJudul}>
                      {item.judul}
                    </ThemedText>
                    <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                      {item.matkul}
                    </ThemedText>
                  </View>
                  {item.status === 'completed' && (
                    <View style={[styles.statusBadge, { backgroundColor: '#4ECDC4' }]}>
                      <ThemedText style={{ color: '#FFF', fontSize: 10 }}>SELESAI</ThemedText>
                    </View>
                  )}
                  {isTerlambat && item.status !== 'completed' && (
                    <View style={[styles.statusBadge, { backgroundColor: '#FF6B6B' }]}>
                      <ThemedText style={{ color: '#FFF', fontSize: 10 }}>TERLAMBAT</ThemedText>
                    </View>
                  )}
                  {isMendekat && item.status !== 'completed' && !isTerlambat && (
                    <View style={[styles.statusBadge, { backgroundColor: '#FFA500' }]}>
                      <ThemedText style={{ color: '#FFF', fontSize: 10 }}>SEGERA</ThemedText>
                    </View>
                  )}
                </View>

                <View style={styles.tugasDetails}>
                  <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                    📅 Deadline: {format(deadline, 'dd MMM yyyy HH:mm')}
                  </ThemedText>
                  <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                    ⏰ Persiapan: {item.waktuPersiapan} menit
                  </ThemedText>
                  {item.status === 'completed' && item.completedAt && (
                    <ThemedText style={{ color: colors.icon, fontSize: 12, marginTop: 4 }}>
                      {item.tepatWaktu ? '✅ Tepat waktu' : '❌ Terlambat'} • 
                      Selesai: {format(parseISO(item.completedAt), 'dd MMM yyyy HH:mm')}
                    </ThemedText>
                  )}
                </View>

                <View style={styles.tugasActions}>
                  {item.status !== 'completed' && (
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: '#4ECDC4' }]}
                      onPress={() => openCompleteModal(item.id)}>
                      <ThemedText style={{ color: '#FFF', fontSize: 12 }}>Selesai</ThemedText>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.tint }]}
                    onPress={() => openEditModal(item)}>
                    <ThemedText style={{ color: '#FFF', fontSize: 12 }}>Edit</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#FF6B6B' }]}
                    onPress={() => handleDelete(item.id)}>
                    <ThemedText style={{ color: '#FFF', fontSize: 12 }}>Hapus</ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.tint }]}
        onPress={openAddModal}>
        <ThemedText style={{ color: '#FFF', fontSize: 24, fontWeight: 'bold' }}>+</ThemedText>
      </TouchableOpacity>

      {/* Modal Add/Edit Tugas */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              {editingId ? 'Edit Tugas' : 'Tambah Tugas'}
            </ThemedText>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Judul Tugas"
              placeholderTextColor={colors.icon}
              value={formData.judul}
              onChangeText={(text) => setFormData({ ...formData, judul: text })}
            />

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Mata Kuliah"
              placeholderTextColor={colors.icon}
              value={formData.matkul}
              onChangeText={(text) => setFormData({ ...formData, matkul: text })}
            />

            <TouchableOpacity
              style={[styles.input, styles.dateInput, { backgroundColor: colors.background, borderColor: colors.icon }]}
              onPress={() => setShowDatePicker(true)}>
              <ThemedText>
                📅 Deadline: {format(formData.deadline, 'dd MMM yyyy HH:mm')}
              </ThemedText>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={formData.deadline}
                mode="datetime"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setFormData({ ...formData, deadline: selectedDate });
                  }
                }}
              />
            )}

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Waktu Persiapan (menit)"
              placeholderTextColor={colors.icon}
              keyboardType="numeric"
              value={formData.waktuPersiapan.toString()}
              onChangeText={(text) => setFormData({ ...formData, waktuPersiapan: parseInt(text) || 0 })}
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

      {/* Modal Complete Tugas */}
      <Modal
        visible={completeModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCompleteModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              Selesai Tugas
            </ThemedText>
            <ThemedText style={{ marginBottom: 20, textAlign: 'center' }}>
              Apakah tugas ini selesai tepat waktu?
            </ThemedText>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#FF6B6B' }]}
                onPress={() => {
                  handleComplete(false);
                }}>
                <ThemedText style={{ color: '#FFF' }}>Terlambat</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#4ECDC4' }]}
                onPress={() => {
                  handleComplete(true);
                }}>
                <ThemedText style={{ color: '#FFF' }}>Tepat Waktu</ThemedText>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.icon, marginTop: 12 }]}
              onPress={() => setCompleteModalVisible(false)}>
              <ThemedText style={{ color: '#FFF' }}>Batal</ThemedText>
            </TouchableOpacity>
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
  emptyCard: {
    padding: 32,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 50,
  },
  tugasCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tugasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  tugasInfo: {
    flex: 1,
  },
  tugasJudul: {
    fontSize: 16,
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  tugasDetails: {
    marginBottom: 12,
  },
  tugasActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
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
  dateInput: {
    justifyContent: 'center',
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

