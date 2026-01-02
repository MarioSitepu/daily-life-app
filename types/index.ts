// Types untuk aplikasi disiplin hidup mahasiswa

export interface JadwalMatkul {
  id: string;
  namaMatkul: string;
  hari: number; // 0 = Minggu, 1 = Senin, dst
  jamMulai: string; // Format: "HH:mm"
  jamSelesai: string;
  ruangan?: string;
  dosen?: string;
  waktuPersiapan: number; // dalam menit
  createdAt: string;
}

export interface Tugas {
  id: string;
  judul: string;
  matkul: string;
  deadline: string; // ISO date string
  waktuPersiapan: number; // dalam menit
  status: 'pending' | 'on-progress' | 'completed' | 'late';
  tepatWaktu: boolean | null; // null = belum selesai, true = tepat waktu, false = terlambat
  completedAt: string | null;
  createdAt: string;
  notifikasiTerakhir: string | null; // timestamp notifikasi terakhir
}

export interface Pengeluaran {
  id: string;
  jumlah: number;
  kategori: string;
  deskripsi?: string;
  tanggal: string; // ISO date string
  createdAt: string;
}

export interface PoinDanStreak {
  poin: number;
  streak: number;
  streakTerakhir: string; // ISO date string
  totalTugasTepatWaktu: number;
  totalTugasTerlambat: number;
  pembatasanJajan: boolean;
  pembatasanJajanSampai: string | null; // ISO date string
  refleksiTerakhir: string | null; // ISO date string
}

export interface NotifikasiConfig {
  enabled: boolean;
  sebelumDeadline: number[]; // array menit sebelum deadline (misal: [1440, 360, 60])
  sebelumMatkul: number[]; // array menit sebelum matkul (misal: [60, 15])
}

