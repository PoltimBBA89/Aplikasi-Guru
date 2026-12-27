// js/jurnal.js
// Logika untuk Absensi Siswa sekali sentuh (H/S/I/A), Jurnal Mengajar & Dokumentasi Foto

let daftarAbsenSementara = {}; // Menyimpan status absen per id_siswa: { id_siswa: 'H'|'S'|'I'|'A' }
let fotoDokumentasiSementara = null; // Menyimpan foto Base64 yang sudah dikompresi

// Mengisi dropdown Kelas & Mapel dan menetapkan tanggal hari ini
async function initHalamanJurnal() {
    const inputTanggal = document.getElementById('jurnal-tanggal');
    if (inputTanggal && !inputTanggal.value) {
        inputTanggal.value = new Date().toISOString().split('T')[0];
    }

    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();

    const selKelas = document.getElementById('jurnal-kelas');
    const selMapel = document.getElementById('jurnal-mapel');

    if (selKelas) {
        const nilaiLama = selKelas.value;
        selKelas.innerHTML = allKelas.length
            ? allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('')
            : `<option value="">-- Buat kelas dulu --</option>`;
        if (nilaiLama && allKelas.some(k => String(k.id) === nilaiLama)) {
            selKelas.value = nilaiLama;
        }
    }

    if (selMapel) {
        const nilaiLama = selMapel.value;
        selMapel.innerHTML = allMapel.length
            ? allMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('')
            : `<option value="">-- Buat mapel dulu --</option>`;
        if (nilaiLama && allMapel.some(m => String(m.id) === nilaiLama)) {
            selMapel.value = nilaiLama;
        }
    }

    await muatSiswaUntukAbsen();
    await loadRiwayatJurnal();
}

// Menangani pemilihan foto dokumentasi & kompresi otomatis agar hemat penyimpanan HP
function prosesFotoDokumentasi(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            // Kompresi ukuran gambar (maksimal lebar 800px)
            const maxWidth = 800;
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            // Ubah ke Base64 JPEG kualitas 70%
            fotoDokumentasiSementara = canvas.toDataURL('image/jpeg', 0.7);

            // Tampilkan pratinjau (preview)
            const previewImg = document.getElementById('jurnal-foto-preview');
            const previewWrap = document.getElementById('jurnal-foto-wrap');
            if (previewImg && previewWrap) {
                previewImg.src = fotoDokumentasiSementara;
                previewWrap.classList.remove('d-none');
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// Menghapus foto yang baru dipilih sebelum disimpan
function hapusFotoSementara() {
    fotoDokumentasiSementara = null;
    const inputFoto = document.getElementById('jurnal-foto');
    const previewWrap = document.getElementById('jurnal-foto-wrap');
    const previewImg = document.getElementById('jurnal-foto-preview');
    if (inputFoto) inputFoto.value = '';
    if (previewImg) previewImg.src = '';
    if (previewWrap) previewWrap.classList.add('d-none');
}

// Memuat daftar siswa berdasarkan kelas yang dipilih untuk absensi
async function muatSiswaUntukAbsen() {
    const idKelas = Number(document.getElementById('jurnal-kelas')?.value || 0);
    const container = document.getElementById('list-absen-siswa');
    const infoJumlah = document.getElementById('absen-info-jumlah');
    if (!container) return;

    daftarAbsenSementara = {};

    if (!idKelas) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Pilih kelas terlebih dahulu.</div>`;
        if (infoJumlah) infoJumlah.textContent = '';
        return;
    }

    let siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();
    siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    if (siswaList.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada siswa di kelas ini. Tambahkan di menu <b>Data → Siswa</b>.</div>`;
        if (infoJumlah) infoJumlah.textContent = '0 siswa';
        return;
    }

    // Set default semua siswa menjadi Hadir ('H')
    siswaList.forEach(s => {
        daftarAbsenSementara[s.id] = 'H';
    });

    container.innerHTML = siswaList.map((s, idx) => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div class="pe-2">
                <div class="fw-semibold small">${idx + 1}. ${s.nama_siswa}</div>
                <small class="text-muted">${s.jenis_kelamin}${s.nis ? ' • ' + s.nis : ''}</small>
            </div>
            <div class="btn-group btn-group-sm" role="group" aria-label="Status absen">
                <button type="button" class="btn btn-success absen-btn-${s.id}" data-status="H" onclick="setStatusAbsen(${s.id}, 'H')">H</button>
                <button type="button" class="btn btn-outline-warning absen-btn-${s.id}" data-status="S" onclick="setStatusAbsen(${s.id}, 'S')">S</button>
                <button type="button" class="btn btn-outline-info absen-btn-${s.id}" data-status="I" onclick="setStatusAbsen(${s.id}, 'I')">I</button>
                <button type="button" class="btn btn-outline-danger absen-btn-${s.id}" data-status="A" onclick="setStatusAbsen(${s.id}, 'A')">A</button>
            </div>
        </div>
    `).join('');

    updateRingkasanAbsen();
}

// Mengubah status absen satu siswa saat tombol ditekan
function setStatusAbsen(idSiswa, status) {
    daftarAbsenSementara[idSiswa] = status;

    const warna = {
        H: { aktif: 'btn-success', non: 'btn-outline-success' },
        S: { aktif: 'btn-warning', non: 'btn-outline-warning' },
        I: { aktif: 'btn-info', non: 'btn-outline-info' },
        A: { aktif: 'btn-danger', non: 'btn-outline-danger' }
    };

    document.querySelectorAll(`.absen-btn-${idSiswa}`).forEach(btn => {
        const st = btn.getAttribute('data-status');
        btn.classList.remove('btn-success', 'btn-warning', 'btn-info', 'btn-danger',
                             'btn-outline-success', 'btn-outline-warning', 'btn-outline-info', 'btn-outline-danger');
        if (st === status) {
            btn.classList.add(warna[st].aktif);
        } else {
            btn.classList.add(warna[st].non);
        }
    });

    updateRingkasanAbsen();
}

// Menampilkan hitungan H / S / I / A di atas daftar absen
function updateRingkasanAbsen() {
    const infoJumlah = document.getElementById('absen-info-jumlah');
    if (!infoJumlah) return;

    const hitung = { H: 0, S: 0, I: 0, A: 0 };
    Object.values(daftarAbsenSementara).forEach(st => {
        if (hitung[st] !== undefined) hitung[st]++;
    });

    infoJumlah.innerHTML = `H:<b>${hitung.H}</b> S:<b>${hitung.S}</b> I:<b>${hitung.I}</b> A:<b>${hitung.A}</b>`;
}

// Menyimpan Jurnal Mengajar, Dokumentasi Foto & seluruh data Absensi siswa
async function simpanJurnalDanAbsen(event) {
    event.preventDefault();

    const tanggal = document.getElementById('jurnal-tanggal').value;
    const idKelas = Number(document.getElementById('jurnal-kelas').value);
    const idMapel = Number(document.getElementById('jurnal-mapel').value);
    const materi = document.getElementById('jurnal-materi').value.trim();
    const statusPelaksanaan = document.getElementById('jurnal-status').value;
    const catatan = document.getElementById('jurnal-catatan').value.trim();

    if (!idKelas || !idMapel) {
        alert('Pilih Kelas dan Mata Pelajaran terlebih dahulu!');
        return;
    }

    if (!materi) {
        alert('Isi Materi / Tujuan Pembelajaran terlebih dahulu!');
        return;
    }

    // 1. Simpan data Jurnal (beserta foto dokumentasi jika ada)
    const idJurnal = await db.jurnal.add({
        tanggal: tanggal,
        id_jadwal: null,
        id_kelas: idKelas,
        id_mapel: idMapel,
        materi: materi,
        status_pelaksanaan: statusPelaksanaan,
        catatan: catatan,
        dokumentasi: fotoDokumentasiSementara
    });

    // 2. Simpan data Absensi semua siswa yang terhubung dengan id_jurnal
    const dataAbsen = Object.entries(daftarAbsenSementara).map(([idSiswa, status]) => ({
        id_jurnal: idJurnal,
        tanggal: tanggal,
        id_kelas: idKelas,
        id_siswa: Number(idSiswa),
        status: status,
        keterangan: ''
    }));

    if (dataAbsen.length > 0) {
        await db.absensi.bulkAdd(dataAbsen);
    }

    alert('Jurnal, Dokumentasi & Absensi berhasil disimpan!');

    // Reset form materi, catatan & foto
    document.getElementById('jurnal-materi').value = '';
    document.getElementById('jurnal-catatan').value = '';
    hapusFotoSementara();

    await muatSiswaUntukAbsen();
    await loadRiwayatJurnal();
    await loadDashboard();
}

// Menampilkan Riwayat Jurnal, Dokumentasi Foto & Rekap Absensi
async function loadRiwayatJurnal() {
    const container = document.getElementById('list-riwayat-jurnal');
    if (!container) return;

    const allJurnal = await db.jurnal.toArray();
    if (allJurnal.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada riwayat jurnal mengajar.</div>`;
        return;
    }

    // Urutkan terbaru di atas
    allJurnal.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);

    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();
    const kelasMap = Object.fromEntries(allKelas.map(k => [k.id, k.nama_kelas]));
    const mapelMap = Object.fromEntries(allMapel.map(m => [m.id, m.nama_mapel]));

    const allAbsen = await db.absensi.toArray();
    const rekapMap = {};
    allAbsen.forEach(a => {
        if (!rekapMap[a.id_jurnal]) rekapMap[a.id_jurnal] = { H: 0, S: 0, I: 0, A: 0 };
        if (rekapMap[a.id_jurnal][a.status] !== undefined) {
            rekapMap[a.id_jurnal][a.status]++;
        }
    });

    container.innerHTML = allJurnal.map(j => {
        const r = rekapMap[j.id] || { H: 0, S: 0, I: 0, A: 0 };
        const badgeStatus = j.status_pelaksanaan === 'Terlaksana'
            ? 'bg-success-subtle text-success'
            : (j.status_pelaksanaan === 'Sebagian' ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger');

        return `
            <div class="border rounded-3 p-2 mb-2 bg-light">
                <div class="d-flex justify-content-between align-items-start mb-1">
                    <div>
                        <span class="badge bg-primary-subtle text-primary me-1">${j.tanggal}</span>
                        <span class="badge ${badgeStatus}">${j.status_pelaksanaan}</span>
                    </div>
                    <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="hapusJurnal(${j.id})" title="Hapus">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
                <div class="fw-bold small">${mapelMap[j.id_mapel] || 'Mapel'} • Kelas ${kelasMap[j.id_kelas] || '-'}</div>
                <div class="small text-dark mt-1">${j.materi}</div>
                ${j.catatan ? `<div class="small text-muted fst-italic mt-1">Catatan: ${j.catatan}</div>` : ''}
                ${j.dokumentasi ? `
                    <div class="mt-2">
                        <img src="${j.dokumentasi}" alt="Dokumentasi Mengajar" class="img-fluid rounded border" style="max-height: 180px; width: 100%; object-fit: cover;">
                    </div>
                ` : ''}
                <div class="d-flex gap-2 mt-2 small">
                    <span class="badge bg-success">H: ${r.H}</span>
                    <span class="badge bg-warning text-dark">S: ${r.S}</span>
                    <span class="badge bg-info text-dark">I: ${r.I}</span>
                    <span class="badge bg-danger">A: ${r.A}</span>
                </div>
            </div>
        `;
    }).join('');
}

async function hapusJurnal(idJurnal) {
    if (!confirm('Hapus jurnal beserta data absensi dan dokumentasi pertemuan ini?')) return;
    await db.jurnal.delete(idJurnal);
    await db.absensi.where('id_jurnal').equals(idJurnal).delete();
    await loadRiwayatJurnal();
    await loadDashboard();
}