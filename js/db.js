// js/db.js
// Skema Database Lokal IndexedDB menggunakan Dexie.js

const db = new Dexie('SiAjarKM_DB');

// Versi 1: Skema awal
db.version(1).stores({
    pengaturan: 'key',
    kelas: '++id, nama_kelas, tingkat',
    mapel: '++id, nama_mapel, kode_mapel',
    siswa: '++id, id_kelas, nama_siswa, nis, nisn',
    jadwal: '++id, hari, id_kelas, id_mapel',
    jurnal: '++id, tanggal, id_kelas, id_mapel',
    absensi: '++id, id_jurnal, id_kelas, id_siswa, status',
    komponen_nilai: '++id, id_kelas, id_mapel, kategori, tanggal',
    nilai: '++id, id_komponen, id_siswa, id_kelas, id_mapel',
    dokumen: '++id, kategori, id_mapel, judul'
});

// Versi 2: Tambah tabel kegiatan_asn (tanpa menghapus data versi 1)
db.version(2).stores({
    pengaturan: 'key',
    kelas: '++id, nama_kelas, tingkat',
    mapel: '++id, nama_mapel, kode_mapel',
    siswa: '++id, id_kelas, nama_siswa, nis, nisn',
    jadwal: '++id, hari, id_kelas, id_mapel',
    jurnal: '++id, tanggal, id_kelas, id_mapel',
    absensi: '++id, id_jurnal, id_kelas, id_siswa, status',
    komponen_nilai: '++id, id_kelas, id_mapel, kategori, tanggal',
    nilai: '++id, id_komponen, id_siswa, id_kelas, id_mapel',
    dokumen: '++id, kategori, id_mapel, judul',
    kegiatan_asn: '++id, tanggal, waktu_mulai, waktu_selesai, tempat'
});

// Inisialisasi profil awal jika belum ada
db.on('populate', () => {
    db.pengaturan.put({
        key: 'profil',
        nama_sekolah: 'SMA Negeri 10 Bombana',
        nama_guru: 'Nama Guru, S.Pd.',
        nip_guru: '-',
        nama_ks: '',
        nip_ks: '',
        pangkat_ks: '',
        tempat_ttd: 'Bombana',
        tahun_ajaran: '2026/2027',
        semester: 'Ganjil'
    });
});