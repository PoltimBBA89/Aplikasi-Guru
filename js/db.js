// js/db.js
// Inisialisasi Database Lokal IndexedDB menggunakan Dexie.js

const db = new Dexie('AdminGuruDB');

// Definisi skema tabel (versi 1)
db.version(1).stores({
    // Data tunggal profil guru & sekolah (key: 'profil')
    pengaturan: 'key',
    
    // Data Master
    kelas: '++id, nama_kelas, tingkat',
    mapel: '++id, nama_mapel, kode_mapel',
    siswa: '++id, nis, nisn, nama_siswa, jenis_kelamin, id_kelas',
    
    // Jadwal Mengajar
    jadwal: '++id, hari, jam_ke, jam_mulai, jam_selesai, id_kelas, id_mapel',
    
    // Jurnal & Absensi (terhubung lewat id_jurnal)
    jurnal: '++id, tanggal, id_jadwal, id_kelas, id_mapel, materi, status_pelaksanaan',
    absensi: '++id, id_jurnal, tanggal, id_kelas, id_siswa, status, keterangan',
    
    // Penilaian (Formatif, Sumatif, SAS)
    komponen_nilai: '++id, id_kelas, id_mapel, kategori, judul, bobot, tanggal',
    nilai_siswa: '++id, id_komponen, id_siswa, skor',
    
    // Administrasi Pembelajaran (ATP, Modul Ajar, Prota, Prosem, dll.)
    dokumen: '++id, kategori, judul, id_mapel, tautan, tanggal_simpan'
});

// Fungsi inisialisasi data awal (Default) jika aplikasi baru pertama kali dibuka
async function initDatabase() {
    try {
        // Meminta izin Persistent Storage agar browser HP tidak menghapus data otomatis
        if (navigator.storage && navigator.storage.persist) {
            const isPersisted = await navigator.storage.persist();
            console.log(`Status penyimpanan permanen (Persistent Storage): ${isPersisted ? 'Aktif' : 'Belum aktif'}`);
        }

        // Cek apakah profil default sudah ada
        const profil = await db.pengaturan.get('profil');
        if (!profil) {
            await db.pengaturan.put({
                key: 'profil',
                nama_sekolah: 'Nama Sekolah Anda',
                nama_guru: 'Nama Guru, S.Pd.',
                nip_guru: '-',
                tahun_ajaran: '2026/2027',
                semester: 'Ganjil'
            });
            console.log('Profil awal berhasil dibuat.');
        }
    } catch (error) {
        console.error('Gagal menginisialisasi database:', error);
    }
}

// Jalankan inisialisasi saat file dimuat
initDatabase();