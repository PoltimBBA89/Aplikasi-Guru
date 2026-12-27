// js/backup.js
// Fitur Export (Backup) & Import (Restore) seluruh database IndexedDB ke file JSON

async function exportBackupJSON() {
    try {
        const dataBackup = {
            versi: 1,
            tanggal_backup: new Date().toISOString(),
            tabel: {
                pengaturan: await db.pengaturan.toArray(),
                kelas: await db.kelas.toArray(),
                mapel: await db.mapel.toArray(),
                siswa: await db.siswa.toArray(),
                jadwal: await db.jadwal.toArray(),
                jurnal: await db.jurnal.toArray(),
                absensi: await db.absensi.toArray(),
                komponen_nilai: await db.komponen_nilai.toArray(),
                nilai_siswa: await db.nilai_siswa.toArray(),
                dokumen: await db.dokumen.toArray()
            }
        };

        const jsonStr = JSON.stringify(dataBackup, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const tgl = new Date().toISOString().split('T')[0];
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-admin-guru-${tgl}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        console.error('Gagal backup:', err);
        alert('Gagal membuat file backup. Coba lagi.');
    }
}

async function importRestoreJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const konfirmasi = confirm(
        'PERINGATAN: Memulihkan data dari file backup akan MENGGANTI seluruh data yang ada saat ini di perangkat. Lanjutkan?'
    );
    if (!konfirmasi) {
        event.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = async function (e) {
        try {
            const parsed = JSON.parse(e.target.result);
            if (!parsed || !parsed.tabel) {
                throw new Error('Format file backup tidak valid.');
            }

            const t = parsed.tabel;

            await db.transaction('rw',
                db.pengaturan, db.kelas, db.mapel, db.siswa,
                db.jadwal, db.jurnal, db.absensi,
                db.komponen_nilai, db.nilai_siswa, db.dokumen,
                async () => {
                    await db.pengaturan.clear();
                    await db.kelas.clear();
                    await db.mapel.clear();
                    await db.siswa.clear();
                    await db.jadwal.clear();
                    await db.jurnal.clear();
                    await db.absensi.clear();
                    await db.komponen_nilai.clear();
                    await db.nilai_siswa.clear();
                    await db.dokumen.clear();

                    if (t.pengaturan?.length) await db.pengaturan.bulkPut(t.pengaturan);
                    if (t.kelas?.length) await db.kelas.bulkPut(t.kelas);
                    if (t.mapel?.length) await db.mapel.bulkPut(t.mapel);
                    if (t.siswa?.length) await db.siswa.bulkPut(t.siswa);
                    if (t.jadwal?.length) await db.jadwal.bulkPut(t.jadwal);
                    if (t.jurnal?.length) await db.jurnal.bulkPut(t.jurnal);
                    if (t.absensi?.length) await db.absensi.bulkPut(t.absensi);
                    if (t.komponen_nilai?.length) await db.komponen_nilai.bulkPut(t.komponen_nilai);
                    if (t.nilai_siswa?.length) await db.nilai_siswa.bulkPut(t.nilai_siswa);
                    if (t.dokumen?.length) await db.dokumen.bulkPut(t.dokumen);
                }
            );

            alert('Seluruh data berhasil dipulihkan!');
            event.target.value = '';
            loadPengaturan();
            loadDashboard();
        } catch (err) {
            console.error('Gagal restore:', err);
            alert('Gagal memulihkan data: pastikan file yang dipilih adalah file backup JSON yang benar.');
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}