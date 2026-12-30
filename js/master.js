// js/master.js
// Logika untuk Pengaturan Profil & Data Master (Kelas, Mapel, Siswa)

// ========================
// 1. PENGATURAN PROFIL
// ========================
async function loadPengaturan() {
    const profil = await db.pengaturan.get('profil');
    if (!profil) return;
    document.getElementById('set-sekolah').value = profil.nama_sekolah || '';
    document.getElementById('set-guru').value = profil.nama_guru || '';
    document.getElementById('set-nip').value = profil.nip_guru || '';
    document.getElementById('set-ks-nama').value = profil.nama_ks || '';
    document.getElementById('set-ks-nip').value = profil.nip_ks || '';
    document.getElementById('set-ks-pangkat').value = profil.pangkat_ks || '';
    const elTempat = document.getElementById('set-tempat-ttd');
    if (elTempat) elTempat.value = profil.tempat_ttd || 'Bombana';
    document.getElementById('set-ta').value = profil.tahun_ajaran || '2026/2027';
    document.getElementById('set-semester').value = profil.semester || 'Ganjil';
    if (typeof updateStatusTombolNotifikasi === 'function') {
        updateStatusTombolNotifikasi();
    }
}

async function simpanPengaturan(event) {
    event.preventDefault();
    const elTempat = document.getElementById('set-tempat-ttd');
    await db.pengaturan.put({
        key: 'profil',
        nama_sekolah: document.getElementById('set-sekolah').value.trim(),
        nama_guru: document.getElementById('set-guru').value.trim(),
        nip_guru: document.getElementById('set-nip').value.trim(),
        nama_ks: document.getElementById('set-ks-nama').value.trim(),
        nip_ks: document.getElementById('set-ks-nip').value.trim(),
        pangkat_ks: document.getElementById('set-ks-pangkat').value.trim(),
        tempat_ttd: (elTempat?.value.trim() || 'Bombana'),
        tahun_ajaran: document.getElementById('set-ta').value.trim(),
        semester: document.getElementById('set-semester').value
    });
    alert('Profil berhasil disimpan!');
    loadDashboard(); // Perbarui tampilan header & beranda
}

// ========================
// 2. DATA KELAS
// ========================
async function loadKelas() {
    const list = await db.kelas.toArray();
    const container = document.getElementById('list-kelas');
    const selectSiswa = document.getElementById('siswa-kelas');
    const filterSiswa = document.getElementById('filter-siswa-kelas');

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada data kelas.</div>`;
    } else {
        container.innerHTML = list.map(k => `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2">
                <div>
                    <div class="fw-semibold">${k.nama_kelas}</div>
                    <small class="text-muted">Tingkat: ${k.tingkat}</small>
                </div>
                <button class="btn btn-sm btn-outline-danger" onclick="hapusKelas(${k.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `).join('');
    }

    // Isi dropdown pilih kelas di tab Siswa
    const options = list.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('');
    const nilaiSiswaLama = selectSiswa.value;
    const nilaiFilterLama = filterSiswa.value;

    selectSiswa.innerHTML = list.length ? options : `<option value="">-- Buat kelas dulu --</option>`;
    filterSiswa.innerHTML = `<option value="">Semua Kelas</option>` + options;

    if (nilaiSiswaLama && list.some(k => String(k.id) === nilaiSiswaLama)) selectSiswa.value = nilaiSiswaLama;
    if (nilaiFilterLama && list.some(k => String(k.id) === nilaiFilterLama)) filterSiswa.value = nilaiFilterLama;
}

async function tambahKelas(event) {
    event.preventDefault();
    const nama = document.getElementById('kelas-nama').value.trim();
    const tingkat = document.getElementById('kelas-tingkat').value;
    if (!nama) return;

    await db.kelas.add({ nama_kelas: nama, tingkat: tingkat });
    document.getElementById('form-kelas').reset();
    loadKelas();
    loadDashboard();
}

async function hapusKelas(id) {
    const [
        jumlahSiswa,
        jumlahJadwal,
        jumlahJurnal,
        jumlahAbsensi,
        jumlahKomponen,
        jumlahNilai
    ] = await Promise.all([
        db.siswa.where('id_kelas').equals(id).count(),
        db.jadwal.where('id_kelas').equals(id).count(),
        db.jurnal.where('id_kelas').equals(id).count(),
        db.absensi.where('id_kelas').equals(id).count(),
        db.komponen_nilai.where('id_kelas').equals(id).count(),
        db.nilai.where('id_kelas').equals(id).count()
    ]);

    const rincian = [
        jumlahSiswa ? `${jumlahSiswa} siswa` : null,
        jumlahJadwal ? `${jumlahJadwal} jadwal` : null,
        jumlahJurnal ? `${jumlahJurnal} jurnal` : null,
        jumlahAbsensi ? `${jumlahAbsensi} absensi` : null,
        jumlahKomponen ? `${jumlahKomponen} komponen nilai` : null,
        jumlahNilai ? `${jumlahNilai} nilai` : null
    ].filter(Boolean);

    const pesan = rincian.length > 0
        ? `Hapus kelas ini beserta seluruh data terkait (${rincian.join(', ')})? Tindakan ini tidak dapat dibatalkan.`
        : 'Hapus kelas ini?';

    if (!confirm(pesan)) return;

    await db.transaction(
        'rw',
        db.kelas,
        db.siswa,
        db.jadwal,
        db.jurnal,
        db.absensi,
        db.komponen_nilai,
        db.nilai,
        async () => {
            await db.nilai.where('id_kelas').equals(id).delete();
            await db.komponen_nilai.where('id_kelas').equals(id).delete();
            await db.absensi.where('id_kelas').equals(id).delete();
            await db.jurnal.where('id_kelas').equals(id).delete();
            await db.jadwal.where('id_kelas').equals(id).delete();
            await db.siswa.where('id_kelas').equals(id).delete();
            await db.kelas.delete(id);
        }
    );

    await loadKelas();
    await loadSiswa();
    if (typeof loadJadwal === 'function') await loadJadwal();
    if (typeof loadRiwayatJurnal === 'function') await loadRiwayatJurnal();
    if (typeof loadKomponenNilai === 'function') await loadKomponenNilai();
    if (typeof loadRekapNilai === 'function') await loadRekapNilai();
    await loadDashboard();
}

// ========================
// 3. DATA MATA PELAJARAN
// ========================
async function loadMapel() {
    const list = await db.mapel.toArray();
    const container = document.getElementById('list-mapel');

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada data mata pelajaran.</div>`;
        return;
    }

    container.innerHTML = list.map(m => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div>
                <div class="fw-semibold">${m.nama_mapel}</div>
                <small class="text-muted">Kode: ${m.kode_mapel || '-'}</small>
            </div>
            <button class="btn btn-sm btn-outline-danger" onclick="hapusMapel(${m.id})">
                <i class="bi bi-trash"></i>
            </button>
        </div>
    `).join('');
}

async function tambahMapel(event) {
    event.preventDefault();
    const nama = document.getElementById('mapel-nama').value.trim();
    const kode = document.getElementById('mapel-kode').value.trim();
    if (!nama) return;

    await db.mapel.add({ nama_mapel: nama, kode_mapel: kode });
    document.getElementById('form-mapel').reset();
    loadMapel();
}

async function hapusMapel(id) {
    if (!confirm('Hapus mata pelajaran ini?')) return;
    await db.mapel.delete(id);
    loadMapel();
}

// ========================
// 4. DATA SISWA, EDIT & IMPOR
// ========================
async function loadSiswa() {
    const filterKelas = document.getElementById('filter-siswa-kelas').value;
    const allKelas = await db.kelas.toArray();
    const kelasMap = Object.fromEntries(allKelas.map(k => [k.id, k.nama_kelas]));

    let list = filterKelas
        ? await db.siswa.where('id_kelas').equals(Number(filterKelas)).toArray()
        : await db.siswa.toArray();

    // Urutkan berdasarkan nama A-Z
    list.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    const container = document.getElementById('list-siswa');
    document.getElementById('count-siswa-label').textContent = `${list.length} siswa`;

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada data siswa.</div>`;
        return;
    }

    container.innerHTML = list.map((s, idx) => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div class="pe-2">
                <div class="fw-semibold">${idx + 1}. ${s.nama_siswa}</div>
                <small class="text-muted">
                    ${kelasMap[s.id_kelas] || 'Tanpa Kelas'} • ${s.jenis_kelamin} ${s.nis ? '• NISN/NIS: ' + s.nis : ''}
                </small>
            </div>
            <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-primary" onclick="editSiswa(${s.id})" title="Edit">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="hapusSiswa(${s.id})" title="Hapus">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Tambah atau Simpan Perubahan (Edit) data siswa
async function simpanSiswa(event) {
    event.preventDefault();
    const editId = document.getElementById('siswa-edit-id').value;
    const idKelas = Number(document.getElementById('siswa-kelas').value);
    const nama = document.getElementById('siswa-nama').value.trim();
    const jk = document.getElementById('siswa-jk').value;
    const nis = document.getElementById('siswa-nis').value.trim();

    if (!idKelas || !nama) {
        alert('Pilih kelas dan isi nama siswa!');
        return;
    }

    const dataSiswa = {
        id_kelas: idKelas,
        nama_siswa: nama,
        jenis_kelamin: jk,
        nis: nis,
        nisn: nis
    };

    if (editId) {
        // Mode Edit: Perbarui data siswa yang ada
        await db.siswa.update(Number(editId), dataSiswa);
        batalEditSiswa();
    } else {
        // Mode Tambah Baru
        await db.siswa.add(dataSiswa);
        document.getElementById('siswa-nama').value = '';
        document.getElementById('siswa-nis').value = '';
    }

    await loadSiswa();
    await loadDashboard();
}

// Memasukkan data siswa ke form untuk diperbaiki
async function editSiswa(id) {
    const s = await db.siswa.get(id);
    if (!s) return;

    await loadKelas();

    document.getElementById('siswa-edit-id').value = s.id;
    document.getElementById('siswa-kelas').value = s.id_kelas;
    document.getElementById('siswa-jk').value = s.jenis_kelamin || 'L';
    document.getElementById('siswa-nama').value = s.nama_siswa || '';
    document.getElementById('siswa-nis').value = s.nis || s.nisn || '';

    // Ubah tampilan judul & tombol form menjadi mode Edit
    document.getElementById('form-siswa-title').innerHTML = `<i class="bi bi-pencil-square text-warning me-1"></i> Edit Data Siswa`;
    const btnSimpan = document.getElementById('btn-simpan-siswa');
    btnSimpan.innerHTML = `<i class="bi bi-check-lg"></i>`;
    btnSimpan.classList.replace('btn-primary', 'btn-warning');
    document.getElementById('btn-batal-edit-siswa').classList.remove('d-none');

    // Scroll halus ke atas agar form langsung terlihat
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Membatalkan mode edit dan mengembalikan form ke kondisi awal
function batalEditSiswa() {
    document.getElementById('siswa-edit-id').value = '';
    document.getElementById('siswa-nama').value = '';
    document.getElementById('siswa-nis').value = '';
    document.getElementById('siswa-jk').value = 'L';

    document.getElementById('form-siswa-title').textContent = 'Tambah Siswa';
    const btnSimpan = document.getElementById('btn-simpan-siswa');
    btnSimpan.innerHTML = `<i class="bi bi-plus-lg"></i>`;
    btnSimpan.classList.replace('btn-warning', 'btn-primary');
    document.getElementById('btn-batal-edit-siswa').classList.add('d-none');
}

// Fitur impor cepat: Format NISN/NIS;Nama;Jenis Kelamin (mendukung pemisah ; , atau Tab Excel)
async function imporSiswaMassal() {
    const idKelas = Number(document.getElementById('siswa-kelas').value);
    const teks = document.getElementById('siswa-impor-teks').value.trim();

    if (!idKelas) {
        alert('Pilih kelas tujuan terlebih dahulu pada dropdown di atas!');
        return;
    }
    if (!teks) {
        alert('Tempel daftar siswa terlebih dahulu!');
        return;
    }

    const baris = teks.split('\n').map(b => b.trim()).filter(b => b.length > 0);
    const dataBaru = [];

    for (const line of baris) {
        // Pisahkan berdasarkan titik koma (;), tab (\t) dari copy Excel, atau koma (,)
        const parts = line.split(/[;\t,]/).map(p => p.trim());

        let nis = '';
        let nama = '';
        let jk = 'L';

        if (parts.length >= 3) {
            // Format lengkap: NISN/NIS;Nama;Jenis Kelamin
            nis = parts[0];
            nama = parts[1];
            jk = parts[2].toUpperCase().startsWith('P') ? 'P' : 'L';
        } else if (parts.length === 2) {
            // Jika hanya 2 kolom: NISN/NIS;Nama
            nis = parts[0];
            nama = parts[1];
        } else {
            // Jika hanya 1 kolom: Nama saja
            nama = parts[0];
        }

        if (nama) {
            dataBaru.push({
                id_kelas: idKelas,
                nama_siswa: nama,
                jenis_kelamin: jk,
                nis: nis,
                nisn: nis
            });
        }
    }

    if (dataBaru.length === 0) {
        alert('Tidak ada data valid yang dapat diimpor.');
        return;
    }

    await db.siswa.bulkAdd(dataBaru);
    document.getElementById('siswa-impor-teks').value = '';
    alert(`${dataBaru.length} siswa berhasil diimpor!`);
    loadSiswa();
    loadDashboard();
}

async function hapusSiswa(id) {
    if (!confirm('Hapus siswa ini?')) return;
    await db.siswa.delete(id);
    if (Number(document.getElementById('siswa-edit-id').value) === id) {
        batalEditSiswa();
    }
    loadSiswa();
    loadDashboard();
}