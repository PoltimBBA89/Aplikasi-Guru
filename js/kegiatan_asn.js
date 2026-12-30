// js/kegiatan_asn.js
// Logika Input, Edit, Kompresi Foto, Riwayat (+ Filter & Hapus per Bulan) & Hapus Jurnal Kegiatan Harian ASN

let fotoAsnSementara = '';

function initHalamanKegiatanASN() {
    const inputTgl = document.getElementById('asn-tanggal');
    const editId = document.getElementById('asn-edit-id');
    if (inputTgl && !inputTgl.value && (!editId || !editId.value)) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        inputTgl.value = `${yyyy}-${mm}-${dd}`;
    }
    loadRiwayatKegiatanASN();
}

function prosesFotoKegiatanASN(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            const maxWidth = 800;
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            fotoAsnSementara = canvas.toDataURL('image/jpeg', 0.65);

            const wrap = document.getElementById('asn-foto-wrap');
            const preview = document.getElementById('asn-foto-preview');
            if (preview && wrap) {
                preview.src = fotoAsnSementara;
                wrap.classList.remove('d-none');
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function hapusFotoAsnSementara() {
    fotoAsnSementara = '';
    const inputFile = document.getElementById('asn-foto');
    const inputKamera = document.getElementById('asn-foto-kamera');
    const wrap = document.getElementById('asn-foto-wrap');
    const preview = document.getElementById('asn-foto-preview');
    if (inputFile) inputFile.value = '';
    if (inputKamera) inputKamera.value = '';
    if (preview) preview.src = '';
    if (wrap) wrap.classList.add('d-none');
}

async function simpanKegiatanASN(event) {
    event.preventDefault();

    const editIdEl = document.getElementById('asn-edit-id');
    const editId = editIdEl ? Number(editIdEl.value) : 0;

    const data = {
        tanggal: document.getElementById('asn-tanggal').value,
        waktu_mulai: document.getElementById('asn-mulai').value,
        waktu_selesai: document.getElementById('asn-selesai').value,
        tempat: document.getElementById('asn-tempat').value.trim(),
        uraian: document.getElementById('asn-uraian').value.trim(),
        hasil: document.getElementById('asn-hasil').value.trim(),
        refleksi: document.getElementById('asn-refleksi').value.trim(),
        tindak_lanjut: document.getElementById('asn-tindak-lanjut').value.trim(),
        dokumentasi: fotoAsnSementara || ''
    };

    if (!data.tanggal || !data.uraian) {
        alert('Tanggal dan Uraian Kegiatan wajib diisi!');
        return;
    }

    if (editId) {
        await db.kegiatan_asn.update(editId, data);
        alert('Perubahan Kegiatan Harian ASN berhasil disimpan!');
        batalEditKegiatanASN();
    } else {
        await db.kegiatan_asn.add(data);
        alert('Kegiatan Harian ASN berhasil disimpan!');
        document.getElementById('asn-uraian').value = '';
        document.getElementById('asn-hasil').value = '';
        document.getElementById('asn-refleksi').value = '';
        document.getElementById('asn-tindak-lanjut').value = '';
        hapusFotoAsnSementara();
    }

    await loadRiwayatKegiatanASN();
}

async function editKegiatanASN(id) {
    const k = await db.kegiatan_asn.get(id);
    if (!k) return;

    document.getElementById('asn-edit-id').value = k.id;
    document.getElementById('asn-tanggal').value = k.tanggal || '';
    document.getElementById('asn-mulai').value = k.waktu_mulai || '07:30';
    document.getElementById('asn-selesai').value = k.waktu_selesai || '09:00';
    document.getElementById('asn-tempat').value = k.tempat || '';
    document.getElementById('asn-uraian').value = k.uraian || '';
    document.getElementById('asn-hasil').value = k.hasil || '';
    document.getElementById('asn-refleksi').value = k.refleksi || '';
    document.getElementById('asn-tindak-lanjut').value = k.tindak_lanjut || '';

    if (k.dokumentasi) {
        fotoAsnSementara = k.dokumentasi;
        document.getElementById('asn-foto-preview').src = k.dokumentasi;
        document.getElementById('asn-foto-wrap').classList.remove('d-none');
    } else {
        hapusFotoAsnSementara();
    }

    document.getElementById('form-asn-title').innerHTML = '<i class="bi bi-pencil-square me-1"></i> Edit Kegiatan Harian ASN';
    document.getElementById('btn-simpan-asn').innerHTML = '<i class="bi bi-check-circle me-1"></i> Simpan Perubahan';
    document.getElementById('btn-simpan-asn').classList.replace('btn-primary', 'btn-warning');
    document.getElementById('btn-batal-edit-asn').classList.remove('d-none');

    document.getElementById('form-asn-card').scrollIntoView({ behavior: 'smooth' });
}

function batalEditKegiatanASN() {
    document.getElementById('asn-edit-id').value = '';
    document.getElementById('asn-uraian').value = '';
    document.getElementById('asn-hasil').value = '';
    document.getElementById('asn-refleksi').value = '';
    document.getElementById('asn-tindak-lanjut').value = '';
    hapusFotoAsnSementara();

    document.getElementById('form-asn-title').innerHTML = '<i class="bi bi-briefcase-fill me-1"></i> Input Kegiatan Harian ASN';
    document.getElementById('btn-simpan-asn').innerHTML = '<i class="bi bi-save me-1"></i> Simpan Kegiatan ASN';
    document.getElementById('btn-simpan-asn').classList.replace('btn-warning', 'btn-primary');
    document.getElementById('btn-batal-edit-asn').classList.add('d-none');
}

function formatHariTanggalIndo(tglStr) {
    if (!tglStr) return '-';
    const d = new Date(tglStr + 'T00:00:00');
    if (isNaN(d.getTime())) return tglStr;
    return d.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function resetFilterBulanASN() {
    const input = document.getElementById('filter-bulan-asn');
    if (input) input.value = '';
    loadRiwayatKegiatanASN();
}

async function hapusKegiatanASNPerBulan() {
    const bulanInput = document.getElementById('filter-bulan-asn')?.value || '';
    if (!bulanInput) {
        alert('Pilih bulan terlebih dahulu pada kolom filter di atas sebelum menghapus per bulan.');
        return;
    }

    const allData = await db.kegiatan_asn.toArray();
    const target = allData.filter(k => (k.tanggal || '').startsWith(bulanInput));

    if (target.length === 0) {
        alert('Tidak ada data kegiatan ASN pada bulan yang dipilih.');
        return;
    }

    const [tahun, bulan] = bulanInput.split('-');
    const namaBulan = new Date(Number(tahun), Number(bulan) - 1, 1)
        .toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

    if (!confirm(`Hapus semua (${target.length}) riwayat kegiatan ASN pada bulan ${namaBulan}? Tindakan ini tidak dapat dibatalkan.`)) {
        return;
    }

    const ids = target.map(k => k.id);
    await db.kegiatan_asn.bulkDelete(ids);

    const editId = Number(document.getElementById('asn-edit-id')?.value || 0);
    if (editId && ids.includes(editId)) {
        batalEditKegiatanASN();
    }

    alert(`${target.length} riwayat kegiatan ASN bulan ${namaBulan} berhasil dihapus.`);
    await loadRiwayatKegiatanASN();
}

async function loadRiwayatKegiatanASN() {
    const container = document.getElementById('list-riwayat-asn');
    const infoCount = document.getElementById('count-riwayat-asn');
    if (!container) return;

    const filterBulan = document.getElementById('filter-bulan-asn')?.value || '';

    let list = await db.kegiatan_asn.toArray();
    if (filterBulan) {
        list = list.filter(k => (k.tanggal || '').startsWith(filterBulan));
    }
    list.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);

    if (infoCount) infoCount.textContent = `${list.length} data`;

    if (list.length === 0) {
        const pesan = filterBulan
            ? 'Tidak ada kegiatan ASN pada bulan yang dipilih.'
            : 'Belum ada catatan kegiatan harian ASN.';
        container.innerHTML = `<div class="text-center text-muted small py-3">${pesan}</div>`;
        return;
    }

    container.innerHTML = list.map(k => `
        <div class="border-bottom py-2">
            <div class="d-flex justify-content-between align-items-start gap-2">
                <div class="flex-grow-1">
                    <div class="fw-semibold small text-primary">
                        ${formatHariTanggalIndo(k.tanggal)} • ${k.waktu_mulai || '-'} - ${k.waktu_selesai || '-'} WITA
                    </div>
                    <div class="small text-muted mb-1"><i class="bi bi-geo-alt me-1"></i>${k.tempat || '-'}</div>
                    <div class="fw-semibold">${k.uraian}</div>
                    ${k.hasil ? `<div class="small"><b>Hasil:</b> ${k.hasil}</div>` : ''}
                    ${k.refleksi ? `<div class="small"><b>Refleksi:</b> ${k.refleksi}</div>` : ''}
                    ${k.tindak_lanjut ? `<div class="small"><b>Tindak Lanjut:</b> ${k.tindak_lanjut}</div>` : ''}
                    ${k.dokumentasi ? `<img src="${k.dokumentasi}" alt="Dokumentasi" class="img-thumbnail mt-2" style="max-height: 90px; object-fit: cover;">` : ''}
                </div>
                <div class="d-flex flex-column gap-1">
                    <button class="btn btn-sm btn-outline-primary py-0 px-2" onclick="editKegiatanASN(${k.id})" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="hapusKegiatanASN(${k.id})" title="Hapus">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

async function hapusKegiatanASN(id) {
    if (!confirm('Hapus catatan kegiatan ASN ini?')) return;
    await db.kegiatan_asn.delete(id);
    if (Number(document.getElementById('asn-edit-id')?.value) === id) {
        batalEditKegiatanASN();
    }
    await loadRiwayatKegiatanASN();
}