// js/export.js
// Logika Export Excel (.csv UTF-8 BOM pemisah ';') untuk Rekap Nilai & Rekap Absensi per Pertemuan

function bersihkanTeksCSV(teks) {
    if (teks === null || teks === undefined) return '';
    return String(teks).replace(/[\r\n]+/g, ' ').replace(/"/g, '""');
}

function unduhFileCSV(namaFile, barisArray) {
    const isiCSV = '\uFEFF' + barisArray
        .map(row => row.map(cell => `"${bersihkanTeksCSV(cell)}"`).join(';'))
        .join('\r\n');

    const blob = new Blob([isiCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = namaFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// 1. Export Rekapitulasi Kehadiran Siswa (Absensi + Rincian per Pertemuan)
async function exportAbsensiCSV() {
    const idKelas = Number(document.getElementById('lap-kelas')?.value);
    const idMapel = Number(document.getElementById('lap-mapel')?.value);
    const tglMulai = document.getElementById('lap-mulai')?.value || '';
    const tglSelesai = document.getElementById('lap-selesai')?.value || '';

    if (!idKelas || !idMapel) {
        alert('Pilih Kelas dan Mata Pelajaran terlebih dahulu!');
        return;
    }

    const kelasObj = await db.kelas.get(idKelas);
    const mapelObj = await db.mapel.get(idMapel);
    const namaKelas = kelasObj ? kelasObj.nama_kelas : 'Kelas';
    const namaMapel = mapelObj ? mapelObj.nama_mapel : 'Mapel';

    let jurnalList = (await db.jurnal.where('id_kelas').equals(idKelas).toArray())
        .filter(j => j.id_mapel === idMapel);

    if (tglMulai) jurnalList = jurnalList.filter(j => j.tanggal >= tglMulai);
    if (tglSelesai) jurnalList = jurnalList.filter(j => j.tanggal <= tglSelesai);
    jurnalList.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || a.id - b.id);

    const totalPertemuan = jurnalList.length;
    const idJurnalSet = new Set(jurnalList.map(j => j.id));

    let siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();
    siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    if (siswaList.length === 0) {
        alert('Belum ada data siswa di kelas ini.');
        return;
    }

    const allAbsen = await db.absensi.where('id_kelas').equals(idKelas).toArray();
    const absenRelevan = allAbsen.filter(a => idJurnalSet.has(a.id_jurnal));

    const rekapSiswa = {};
    const statusPerPertemuan = {};
    siswaList.forEach(s => {
        rekapSiswa[s.id] = { H: 0, S: 0, I: 0, A: 0 };
        statusPerPertemuan[s.id] = {};
    });

    absenRelevan.forEach(a => {
        if (rekapSiswa[a.id_siswa] && rekapSiswa[a.id_siswa][a.status] !== undefined) {
            rekapSiswa[a.id_siswa][a.status]++;
            statusPerPertemuan[a.id_siswa][a.id_jurnal] = a.status;
        }
    });

    const headerKolom = ['No', 'NISN/NIS', 'Nama Siswa', 'L/P'];
    jurnalList.forEach((j, idx) => {
        headerKolom.push(`P${idx + 1} (${j.tanggal})`);
    });
    headerKolom.push('Jml Pertemuan', 'Hadir (H)', 'Sakit (S)', 'Izin (I)', 'Alpha (A)', '% Kehadiran');

    const rows = [
        ['REKAPITULASI KEHADIRAN SISWA PER PERTEMUAN'],
        ['Kelas', namaKelas],
        ['Mata Pelajaran', namaMapel],
        ['Periode', `${tglMulai || 'Awal'} s.d. ${tglSelesai || 'Sekarang'}`],
        ['Total Pertemuan', totalPertemuan],
        [],
        headerKolom
    ];

    siswaList.forEach((s, idx) => {
        const r = rekapSiswa[s.id];
        const persen = totalPertemuan > 0 ? Math.round((r.H / totalPertemuan) * 100) + '%' : '-';
        const rowData = [
            idx + 1,
            s.nis || s.nisn || '-',
            s.nama_siswa,
            s.jenis_kelamin || '-'
        ];
        jurnalList.forEach(j => {
            rowData.push(statusPerPertemuan[s.id][j.id] || '-');
        });
        rowData.push(totalPertemuan, r.H, r.S, r.I, r.A, persen);
        rows.push(rowData);
    });

    const tgl = new Date().toISOString().split('T')[0];
    const safeKelas = namaKelas.replace(/[^a-zA-Z0-9]/g, '_');
    const safeMapel = namaMapel.replace(/[^a-zA-Z0-9]/g, '_');
    unduhFileCSV(`Rekap_Absensi_${safeKelas}_${safeMapel}_${tgl}.csv`, rows);
}

// 2. Export Rekap Nilai Akhir Siswa
async function exportRekapNilaiCSV() {
    const idKelas = Number(document.getElementById('rekap-kelas')?.value);
    const idMapel = Number(document.getElementById('rekap-mapel')?.value);

    if (!idKelas || !idMapel) {
        alert('Pilih Kelas dan Mata Pelajaran terlebih dahulu!');
        return;
    }

    const kelasObj = await db.kelas.get(idKelas);
    const mapelObj = await db.mapel.get(idMapel);
    const namaKelas = kelasObj ? kelasObj.nama_kelas : 'Kelas';
    const namaMapel = mapelObj ? mapelObj.nama_mapel : 'Mapel';

    const siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();
    siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    if (siswaList.length === 0) {
        alert('Belum ada data siswa di kelas ini.');
        return;
    }

    const komponenList = (await db.komponen_nilai.where('id_kelas').equals(idKelas).toArray())
        .filter(k => k.id_mapel === idMapel);

    const idKomponenSet = new Set(komponenList.map(k => k.id));
    const allNilai = (await db.nilai.toArray())
        .filter(n => idKomponenSet.has(n.id_komponen));

    const mapNilai = {};
    allNilai.forEach(n => {
        if (!mapNilai[n.id_siswa]) mapNilai[n.id_siswa] = {};
        mapNilai[n.id_siswa][n.id_komponen] = Number(n.skor);
    });

    const headerTabel = ['No', 'NISN/NIS', 'Nama Siswa', 'L/P'];
    komponenList.forEach(k => {
        headerTabel.push(`${k.judul} (${k.kategori})`);
    });
    headerTabel.push('Rata-rata / Nilai Akhir');

    const rows = [
        ['REKAPITULASI NILAI SISWA'],
        ['Kelas', namaKelas],
        ['Mata Pelajaran', namaMapel],
        [],
        headerTabel
    ];

    siswaList.forEach((s, idx) => {
        const nilaiSiswa = mapNilai[s.id] || {};
        let totalSkorBobot = 0;
        let totalBobot = 0;

        const rowData = [
            idx + 1,
            s.nis || s.nisn || '-',
            s.nama_siswa,
            s.jenis_kelamin || '-'
        ];

        komponenList.forEach(k => {
            const skor = nilaiSiswa[k.id];
            const bobot = Number(k.bobot) || 1;
            if (skor !== undefined && !isNaN(skor)) {
                rowData.push(skor);
                totalSkorBobot += skor * bobot;
                totalBobot += bobot;
            } else {
                rowData.push('');
            }
        });

        const nilaiAkhir = totalBobot > 0 ? Math.round((totalSkorBobot / totalBobot) * 100) / 100 : '-';
        rowData.push(nilaiAkhir);
        rows.push(rowData);
    });

    const tgl = new Date().toISOString().split('T')[0];
    const safeKelas = namaKelas.replace(/[^a-zA-Z0-9]/g, '_');
    const safeMapel = namaMapel.replace(/[^a-zA-Z0-9]/g, '_');
    unduhFileCSV(`Rekap_Nilai_${safeKelas}_${safeMapel}_${tgl}.csv`, rows);
}