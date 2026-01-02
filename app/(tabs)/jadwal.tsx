import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/context/AppContext';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function JadwalScreen() {
  const { jadwal, addJadwal, updateJadwal, deleteJadwal } = useApp();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    namaMatkul: '',
    hari: 1,
    jamMulai: '08:00',
    jamSelesai: '09:40',
    ruangan: '',
    dosen: '',
    waktuPersiapan: 15,
  });

  const resetForm = () => {
    setFormData({
      namaMatkul: '',
      hari: 1,
      jamMulai: '08:00',
      jamSelesai: '09:40',
      ruangan: '',
      dosen: '',
      waktuPersiapan: 15,
    });
    setEditingId(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item: typeof jadwal[0]) => {
    setFormData({
      namaMatkul: item.namaMatkul,
      hari: item.hari,
      jamMulai: item.jamMulai,
      jamSelesai: item.jamSelesai,
      ruangan: item.ruangan || '',
      dosen: item.dosen || '',
      waktuPersiapan: item.waktuPersiapan,
    });
    setEditingId(item.id);
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!formData.namaMatkul.trim()) {
      Alert.alert('Error', 'Nama matkul harus diisi');
      return;
    }

    if (editingId) {
      updateJadwal(editingId, formData);
    } else {
      addJadwal(formData);
    }
    setModalVisible(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Hapus Jadwal',
      'Apakah Anda yakin ingin menghapus jadwal ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => deleteJadwal(id) },
      ]
    );
  };

  // Group jadwal by hari
  const jadwalByHari = HARI.map((namaHari, index) => ({
    hari: index,
    namaHari,
    items: jadwal.filter(j => j.hari === index).sort((a, b) => a.jamMulai.localeCompare(b.jamMulai)),
  }));

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {jadwalByHari.map(({ hari, namaHari, items }) => (
          <View key={hari} style={styles.hariSection}>
            <ThemedText type="subtitle" style={styles.hariTitle}>{namaHari}</ThemedText>
            {items.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.background }]}>
                <ThemedText style={{ color: colors.icon }}>Tidak ada jadwal</ThemedText>
              </View>
            ) : (
              items.map(item => (
                <View key={item.id} style={[styles.jadwalCard, { backgroundColor: colors.background }]}>
                  <View style={styles.jadwalHeader}>
                    <View style={styles.jadwalTime}>
                      <ThemedText type="defaultSemiBold">{item.jamMulai}</ThemedText>
                      <ThemedText style={{ color: colors.icon }}>-</ThemedText>
                      <ThemedText type="defaultSemiBold">{item.jamSelesai}</ThemedText>
                    </View>
                    <View style={styles.jadwalActions}>
                      <TouchableOpacity
                        onPress={() => openEditModal(item)}
                        style={[styles.actionButton, { backgroundColor: colors.tint }]}>
                        <ThemedText style={{ color: '#FFF', fontSize: 12 }}>Edit</ThemedText>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDelete(item.id)}
                        style={[styles.actionButton, { backgroundColor: '#FF6B6B' }]}>
                        <ThemedText style={{ color: '#FFF', fontSize: 12 }}>Hapus</ThemedText>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <ThemedText type="defaultSemiBold" style={styles.matkulName}>
                    {item.namaMatkul}
                  </ThemedText>
                  {item.ruangan && (
                    <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                      📍 {item.ruangan}
                    </ThemedText>
                  )}
                  {item.dosen && (
                    <ThemedText style={{ color: colors.icon, fontSize: 12 }}>
                      👤 {item.dosen}
                    </ThemedText>
                  )}
                  <ThemedText style={{ color: colors.icon, fontSize: 12, marginTop: 4 }}>
                    ⏰ Persiapan: {item.waktuPersiapan} menit sebelum kelas
                  </ThemedText>
                </View>
              ))
            )}
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.tint }]}
        onPress={openAddModal}>
        <ThemedText style={{ color: '#FFF', fontSize: 24, fontWeight: 'bold' }}>+</ThemedText>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              {editingId ? 'Edit Jadwal' : 'Tambah Jadwal'}
            </ThemedText>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Nama Matkul"
              placeholderTextColor={colors.icon}
              value={formData.namaMatkul}
              onChangeText={(text) => setFormData({ ...formData, namaMatkul: text })}
            />

            <View style={styles.pickerContainer}>
              <ThemedText style={styles.label}>Hari</ThemedText>
              <View style={styles.hariPicker}>
                {HARI.map((nama, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.hariOption,
                      {
                        backgroundColor: formData.hari === index ? colors.tint : colors.background,
                        borderColor: colors.icon,
                      },
                    ]}
                    onPress={() => setFormData({ ...formData, hari: index })}>
                    <ThemedText
                      style={{
                        color: formData.hari === index ? '#FFF' : colors.text,
                        fontSize: 12,
                      }}>
                      {nama}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.timeRow}>
              <View style={styles.timeInput}>
                <ThemedText style={styles.label}>Jam Mulai</ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
                  placeholder="08:00"
                  placeholderTextColor={colors.icon}
                  value={formData.jamMulai}
                  onChangeText={(text) => setFormData({ ...formData, jamMulai: text })}
                />
              </View>
              <View style={styles.timeInput}>
                <ThemedText style={styles.label}>Jam Selesai</ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
                  placeholder="09:40"
                  placeholderTextColor={colors.icon}
                  value={formData.jamSelesai}
                  onChangeText={(text) => setFormData({ ...formData, jamSelesai: text })}
                />
              </View>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Ruangan (opsional)"
              placeholderTextColor={colors.icon}
              value={formData.ruangan}
              onChangeText={(text) => setFormData({ ...formData, ruangan: text })}
            />

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
              placeholder="Dosen (opsional)"
              placeholderTextColor={colors.icon}
              value={formData.dosen}
              onChangeText={(text) => setFormData({ ...formData, dosen: text })}
            />

            <View style={styles.pickerContainer}>
              <ThemedText style={styles.label}>Waktu Persiapan (menit)</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.icon }]}
                placeholder="15"
                placeholderTextColor={colors.icon}
                keyboardType="numeric"
                value={formData.waktuPersiapan.toString()}
                onChangeText={(text) => setFormData({ ...formData, waktuPersiapan: parseInt(text) || 0 })}
              />
            </View>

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
  hariSection: {
    marginBottom: 24,
  },
  hariTitle: {
    marginBottom: 12,
    fontSize: 18,
  },
  emptyCard: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  jadwalCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  jadwalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  jadwalTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  jadwalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  matkulName: {
    marginBottom: 4,
    fontSize: 16,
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
  pickerContainer: {
    marginBottom: 12,
  },
  hariPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hariOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 80,
    alignItems: 'center',
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  timeInput: {
    flex: 1,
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

