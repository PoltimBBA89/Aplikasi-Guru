// js/backup.js
// Fitur Export Backup (.json) dan Import Restore (.json)

async function exportBackupJSON() {
    try {
        const data = {
            versi: 2,
            tanggal_backup: new Date().toISOString(),
            pengaturan: await db.pengaturan.toArray(),
            kelas: await db.kelas.toArray(),
            mapel: await db.mapel.toArray(),
            siswa: await db.siswa.toArray(),
            jadwal: await db.jadwal.toArray(),
            jurnal: await db.jurnal.toArray(),
            absensi: await db.absensi.toArray(),
            komponen_nilai: await db.komponen_nilai.toArray(),
            nilai: await db.nilai.toArray(),
            dokumen: await db.dokumen.toArray(),
            kegiatan_asn: await db.kegiatan_asn.toArray()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const tgl = new Date().toISOString().split('T')[0];
        a.href = url;
        a.download = `backup-siajar-km-${tgl}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        alert('Gagal membuat backup: ' + err.message);
    }
}

async function importRestoreJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!confirm('Pulihkan data dari file backup ini? Seluruh data saat ini akan diganti dengan isi file backup.')) {
        event.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = async function (e) {
        try {
            const data = JSON.parse(e.target.result);
            await db.transaction('rw', db.tables, async () => {
                for (const table of db.tables) {
                    if (Array.isArray(data[table.name])) {
                        await table.clear();
                        if (data[table.name].length > 0) {
                            await table.bulkPut(data[table.name]);
                        }
                    }
                }
            });
            alert('Data berhasil dipulihkan!');
            loadDashboard();
            loadPengaturan();
        } catch (err) {
            alert('File backup tidak valid atau rusak: ' + err.message);
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}