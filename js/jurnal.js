// js/jurnal.js - Modul Absensi, Jurnal Mengajar & Dokumentasi Foto

let fotoJurnalBase64 = null;

async function initHalamanJurnal() {
    const tglInput = document.getElementById('jurnal-tanggal');
    if (tglInput && !tglInput.value) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        tglInput.value = `${yyyy}-${mm}-${dd}`;
    }

    const daftarKelas = await db.kelas.toArray();
    const daftarMapel = await db.mapel.toArray();

    const selKelas = document.getElementById('jurnal-kelas');
    const selMapel = document.getElementById('jurnal-mapel');
    const selFilterKelas = document.getElementById('filter-kelas-jurnal');

    const prevKelas = selKelas ? selKelas.value : '';
    const prevMapel = selMapel ? selMapel.value : '';
    const prevFilter = selFilterKelas ? selFilterKelas.value : '';

    if (selKelas) {
        selKelas.innerHTML = '<option value="">-- Pilih Kelas --</option>' +
            daftarKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('');
        if (prevKelas) selKelas.value = prevKelas;
    }

    if (selMapel) {
        selMapel.innerHTML = '<option value="">-- Pilih Mapel --</option>' +
            daftarMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('');
        if (prevMapel) selMapel.value = prevMapel;
    }

    if (selFilterKelas) {
        selFilterKelas.innerHTML = '<option value="">Semua Kelas</option>' +
            daftarKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('');
        if (prevFilter) selFilterKelas.value = prevFilter;
    }

    // Auto-isi Kelas & Mapel sesuai jadwal mengajar yang sedang berlangsung (jika bukan mode Edit)
    const editId = document.getElementById('jurnal-edit-id')?.value;
    if (!editId) {
        await isiOtomatisDariJadwalSekarang();
    }

    await muatSiswaUntukAbsen();
    await loadRiwayatJurnal();
}

async function isiOtomatisDariJadwalSekarang() {
    const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const now = new Date();
    const hariIni = namaHari[now.getDay()];
    if (hariIni === 'Minggu') return;

    const menitSekarang = now.getHours() * 60 + now.getMinutes();
    const keMenit = str => {
        if (!str || !str.includes(':')) return -1;
        const [h, m] = str.split(':').map(Number);
        return h * 60 + m;
    };

    const jadwalHariIni = await db.jadwal.where('hari').equals(hariIni).toArray();
    const jadwalAktif = jadwalHariIni.find(j => {
        const mulai = keMenit(j.jam_mulai);
        const selesai = keMenit(j.jam_selesai);
        return mulai >= 0 && selesai >= 0 && menitSekarang >= mulai && menitSekarang <= selesai;
    });

    if (!jadwalAktif) return;

    const selKelas = document.getElementById('jurnal-kelas');
    const selMapel = document.getElementById('jurnal-mapel');
    if (selKelas) selKelas.value = String(jadwalAktif.id_kelas);
    if (selMapel) selMapel.value = String(jadwalAktif.id_mapel);
}

async function muatSiswaUntukAbsen(dataAbsensiLama = null) {
    const kelasId = Number(document.getElementById('jurnal-kelas').value);
    const container = document.getElementById('list-absen-siswa');
    const badgeJumlah = document.getElementById('absen-info-jumlah');

    if (!kelasId) {
        container.innerHTML = '<div class="text-muted small text-center py-3">Pilih kelas terlebih dahulu untuk menampilkan daftar siswa.</div>';
        badgeJumlah.textContent = '-';
        return;
    }

    const siswaList = await db.siswa.where('id_kelas').equals(kelasId).sortBy('nama_siswa');
    badgeJumlah.textContent = `${siswaList.length} siswa`;

    if (siswaList.length === 0) {
        container.innerHTML = '<div class="text-muted small text-center py-3">Belum ada siswa di kelas ini. Tambahkan di menu Data → Siswa.</div>';
        return;
    }

    const mapAbsen = {};
    if (Array.isArray(dataAbsensiLama)) {
        dataAbsensiLama.forEach(a => {
            mapAbsen[a.id_siswa] = a.status;
        });
    }

    container.innerHTML = siswaList.map((s, idx) => {
        const statusAktif = mapAbsen[s.id] || 'H';
        const namaTampil = s.nama_siswa || '-';
        const nisTampil = s.nisn || s.nis || '-';
        const jkTampil = s.jk || s.jenis_kelamin || 'L';

        return `
        <div class="d-flex align-items-center justify-content-between py-2 border-bottom absen-row" data-siswa-id="${s.id}">
            <div class="me-2" style="min-width: 0;">
                <div class="small fw-semibold text-truncate">${idx + 1}. ${namaTampil}</div>
                <div class="text-muted" style="font-size: 0.7rem;">${nisTampil} • ${jkTampil}</div>
            </div>
            <div class="btn-group btn-group-sm flex-shrink-0" role="group">
                <input type="radio" class="btn-check" name="absen_${s.id}" id="absen_${s.id}_H" value="H" ${statusAktif === 'H' ? 'checked' : ''}>
                <label class="btn btn-outline-success py-0 px-2" for="absen_${s.id}_H">H</label>

                <input type="radio" class="btn-check" name="absen_${s.id}" id="absen_${s.id}_S" value="S" ${statusAktif === 'S' ? 'checked' : ''}>
                <label class="btn btn-outline-warning py-0 px-2" for="absen_${s.id}_S">S</label>

                <input type="radio" class="btn-check" name="absen_${s.id}" id="absen_${s.id}_I" value="I" ${statusAktif === 'I' ? 'checked' : ''}>
                <label class="btn btn-outline-info py-0 px-2" for="absen_${s.id}_I">I</label>

                <input type="radio" class="btn-check" name="absen_${s.id}" id="absen_${s.id}_A" value="A" ${statusAktif === 'A' ? 'checked' : ''}>
                <label class="btn btn-outline-danger py-0 px-2" for="absen_${s.id}_A">A</label>
            </div>
        </div>`;
    }).join('');
}

function prosesFotoDokumentasi(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => {
        const img = new Image();
        img.onload = () => {
            const maxDim = 900;
            let width = img.width;
            let height = img.height;

            if (width > maxDim || height > maxDim) {
                if (width > height) {
                    height = Math.round((height * maxDim) / width);
                    width = maxDim;
                } else {
                    width = Math.round((width * maxDim) / height);
                    height = maxDim;
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            fotoJurnalBase64 = canvas.toDataURL('image/jpeg', 0.65);
            const preview = document.getElementById('jurnal-foto-preview');
            const wrap = document.getElementById('jurnal-foto-wrap');
            if (preview && wrap) {
                preview.src = fotoJurnalBase64;
                wrap.classList.remove('d-none');
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function hapusFotoSementara() {
    fotoJurnalBase64 = null;
    const f1 = document.getElementById('jurnal-foto');
    const f2 = document.getElementById('jurnal-foto-kamera');
    const preview = document.getElementById('jurnal-foto-preview');
    const wrap = document.getElementById('jurnal-foto-wrap');
    if (f1) f1.value = '';
    if (f2) f2.value = '';
    if (preview) preview.src = '';
    if (wrap) wrap.classList.add('d-none');
}

async function simpanJurnalDanAbsen(event) {
    event.preventDefault();

    const editId = document.getElementById('jurnal-edit-id').value;
    const tanggal = document.getElementById('jurnal-tanggal').value;
    const kelasId = Number(document.getElementById('jurnal-kelas').value);
    const mapelId = Number(document.getElementById('jurnal-mapel').value);
    const tujuanPembelajaran = document.getElementById('jurnal-tujuan').value.trim();
    const materi = document.getElementById('jurnal-materi').value.trim();
    const status = document.getElementById('jurnal-status').value;
    const catatan = document.getElementById('jurnal-catatan').value.trim();

    if (!kelasId || !mapelId) {
        alert('Pilih Kelas dan Mata Pelajaran terlebih dahulu.');
        return;
    }

    const dataJurnal = {
        tanggal,
        id_kelas: kelasId,
        id_mapel: mapelId,
        tujuan_pembelajaran: tujuanPembelajaran,
        materi,
        status,
        catatan,
        foto: fotoJurnalBase64 || null
    };

    try {
        let jurnalId;
        if (editId) {
            jurnalId = Number(editId);
            await db.jurnal.update(jurnalId, dataJurnal);
            await db.absensi.where('id_jurnal').equals(jurnalId).delete();
        } else {
            jurnalId = await db.jurnal.add(dataJurnal);
        }

        const rows = document.querySelectorAll('#list-absen-siswa .absen-row');
        const absenItems = [];
        rows.forEach(row => {
            const siswaId = Number(row.getAttribute('data-siswa-id'));
            const checked = row.querySelector(`input[name="absen_${siswaId}"]:checked`);
            const statusAbsen = checked ? checked.value : 'H';
            absenItems.push({
                id_jurnal: jurnalId,
                id_siswa: siswaId,
                id_kelas: kelasId,
                tanggal,
                status: statusAbsen
            });
        });

        if (absenItems.length > 0) {
            await db.absensi.bulkAdd(absenItems);
        }

        alert(editId ? 'Perubahan jurnal & absensi berhasil disimpan!' : 'Jurnal & absensi berhasil disimpan!');
        batalEditJurnal();
        await loadRiwayatJurnal();
        if (typeof loadDashboard === 'function') loadDashboard();
    } catch (err) {
        console.error('Gagal menyimpan jurnal:', err);
        alert('Terjadi kesalahan saat menyimpan data.');
    }
}

async function editJurnal(id) {
    const j = await db.jurnal.get(id);
    if (!j) return;

    const absenList = await db.absensi.where('id_jurnal').equals(id).toArray();

    document.getElementById('jurnal-edit-id').value = j.id;
    document.getElementById('jurnal-tanggal').value = j.tanggal;
    document.getElementById('jurnal-kelas').value = j.id_kelas;
    document.getElementById('jurnal-mapel').value = j.id_mapel;
    document.getElementById('jurnal-tujuan').value = j.tujuan_pembelajaran || '';
    document.getElementById('jurnal-materi').value = j.materi || '';
    document.getElementById('jurnal-status').value = j.status || 'Terlaksana';
    document.getElementById('jurnal-catatan').value = j.catatan || '';

    if (j.foto) {
        fotoJurnalBase64 = j.foto;
        document.getElementById('jurnal-foto-preview').src = j.foto;
        document.getElementById('jurnal-foto-wrap').classList.remove('d-none');
    } else {
        hapusFotoSementara();
    }

    await muatSiswaUntukAbsen(absenList);

    document.getElementById('form-jurnal-title').innerHTML = '<i class="bi bi-pencil-square text-warning me-1"></i> Edit Jurnal & Absensi';
    document.getElementById('btn-simpan-jurnal').innerHTML = '<i class="bi bi-check-circle me-1"></i> Simpan Perubahan';
    document.getElementById('btn-batal-edit-jurnal').classList.remove('d-none');

    const tabBtn = document.getElementById('btn-tab-input-jurnal');
    if (tabBtn) new bootstrap.Tab(tabBtn).show();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function batalEditJurnal() {
    document.getElementById('jurnal-edit-id').value = '';
    document.getElementById('jurnal-tujuan').value = '';
    document.getElementById('jurnal-materi').value = '';
    document.getElementById('jurnal-status').value = 'Terlaksana';
    document.getElementById('jurnal-catatan').value = '';
    hapusFotoSementara();

    document.getElementById('form-jurnal-title').innerHTML = '<i class="bi bi-journal-plus text-primary me-1"></i> Informasi Pertemuan';
    document.getElementById('btn-simpan-jurnal').innerHTML = '<i class="bi bi-save me-1"></i> Simpan Jurnal & Absensi';
    document.getElementById('btn-batal-edit-jurnal').classList.add('d-none');

    muatSiswaUntukAbsen();
}

async function hapusJurnal(id) {
    if (!confirm('Hapus data jurnal dan absensi pertemuan ini?')) return;
    await db.absensi.where('id_jurnal').equals(id).delete();
    await db.jurnal.delete(id);
    await loadRiwayatJurnal();
    if (typeof loadDashboard === 'function') loadDashboard();
}

function resetFilterKelasJurnal() {
    const sel = document.getElementById('filter-kelas-jurnal');
    if (sel) sel.value = '';
    loadRiwayatJurnal();
}

async function loadRiwayatJurnal() {
    const container = document.getElementById('list-riwayat-jurnal');
    const countLabel = document.getElementById('count-riwayat-jurnal');
    if (!container) return;

    const filterKelas = document.getElementById('filter-kelas-jurnal')?.value || '';

    const [semuaJurnal, semuaKelas, semuaMapel, semuaSiswa, semuaAbsen] = await Promise.all([
        db.jurnal.toArray(),
        db.kelas.toArray(),
        db.mapel.toArray(),
        db.siswa.toArray(),
        db.absensi.toArray()
    ]);

    const mapKelas = Object.fromEntries(semuaKelas.map(k => [k.id, k.nama_kelas]));
    const mapMapel = Object.fromEntries(semuaMapel.map(m => [m.id, m.nama_mapel]));
    const mapSiswa = Object.fromEntries(semuaSiswa.map(s => [s.id, s.nama_siswa]));

    let filtered = semuaJurnal;
    if (filterKelas) {
        filtered = filtered.filter(j => String(j.id_kelas) === String(filterKelas));
    }

    filtered.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);

    if (countLabel) countLabel.textContent = `${filtered.length} data`;

    if (filtered.length === 0) {
        container.innerHTML = '<div class="text-muted small text-center py-3">Belum ada riwayat jurnal mengajar.</div>';
        return;
    }

    container.innerHTML = filtered.map(j => {
        const absenPertemuan = semuaAbsen.filter(a => a.id_jurnal === j.id);
        const hCount = absenPertemuan.filter(a => a.status === 'H').length;
        const sList = absenPertemuan.filter(a => a.status === 'S').map(a => mapSiswa[a.id_siswa] || 'Siswa');
        const iList = absenPertemuan.filter(a => a.status === 'I').map(a => mapSiswa[a.id_siswa] || 'Siswa');
        const aList = absenPertemuan.filter(a => a.status === 'A').map(a => mapSiswa[a.id_siswa] || 'Siswa');

        const detailSIA = [];
        if (sList.length > 0) detailSIA.push(`<div class="text-warning-emphasis" style="font-size:0.75rem;"><strong>Sakit (${sList.length}):</strong> ${sList.join(', ')}</div>`);
        if (iList.length > 0) detailSIA.push(`<div class="text-info-emphasis" style="font-size:0.75rem;"><strong>Izin (${iList.length}):</strong> ${iList.join(', ')}</div>`);
        if (aList.length > 0) detailSIA.push(`<div class="text-danger" style="font-size:0.75rem;"><strong>Alpha (${aList.length}):</strong> ${aList.join(', ')}</div>`);

        return `
        <div class="border rounded-3 p-2 mb-2 bg-white shadow-sm">
            <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                    <div class="fw-bold small text-primary">${mapKelas[j.id_kelas] || '-'} • ${mapMapel[j.id_mapel] || '-'}</div>
                    <div class="text-muted" style="font-size: 0.72rem;">
                        <i class="bi bi-calendar3 me-1"></i>${j.tanggal} • <span class="badge bg-light text-dark border">${j.status || 'Terlaksana'}</span>
                    </div>
                </div>
                <div class="btn-group btn-group-sm flex-shrink-0">
                    <button type="button" class="btn btn-outline-warning py-0 px-2" onclick="editJurnal(${j.id})" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-danger py-0 px-2" onclick="hapusJurnal(${j.id})" title="Hapus">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
            <div class="small mt-2"><strong>TP:</strong> ${j.tujuan_pembelajaran || '-'}</div>
            <div class="small text-muted"><strong>Materi:</strong> ${j.materi || '-'}</div>
            ${j.catatan ? `<div class="small text-secondary fst-italic">Catatan: ${j.catatan}</div>` : ''}
            <div class="mt-2 pt-1 border-top">
                <div class="d-flex flex-wrap gap-1 mb-1">
                    <span class="badge bg-success-subtle text-success">H: ${hCount}</span>
                    <span class="badge bg-warning-subtle text-warning-emphasis">S: ${sList.length}</span>
                    <span class="badge bg-info-subtle text-info-emphasis">I: ${iList.length}</span>
                    <span class="badge bg-danger-subtle text-danger">A: ${aList.length}</span>
                </div>
                ${detailSIA.join('')}
            </div>
            ${j.foto ? `<img src="${j.foto}" class="img-fluid rounded border mt-2" style="max-height:130px; object-fit:cover;" alt="Dokumentasi">` : ''}
        </div>`;
    }).join('');
}