// js/kegiatan_asn.js
// Logika Input, Kompresi Foto, Riwayat & Hapus Jurnal Kegiatan Harian ASN

let fotoAsnSementara = '';

function initHalamanKegiatanASN() {
    const inputTgl = document.getElementById('asn-tanggal');
    if (inputTgl && !inputTgl.value) {
        inputTgl.value = new Date().toISOString().split('T')[0];
    }
    loadRiwayatKegiatanASN();
}

// Kompresi foto dokumentasi kegiatan ASN agar penyimpanan HP tetap ringan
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
    const wrap = document.getElementById('asn-foto-wrap');
    const preview = document.getElementById('asn-foto-preview');
    if (inputFile) inputFile.value = '';
    if (preview) preview.src = '';
    if (wrap) wrap.classList.add('d-none');
}

async function simpanKegiatanASN(event) {
    event.preventDefault();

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

    await db.kegiatan_asn.add(data);

    // Reset form (sisakan tanggal & tempat agar cepat input berikutnya)
    document.getElementById('asn-uraian').value = '';
    document.getElementById('asn-hasil').value = '';
    document.getElementById('asn-refleksi').value = '';
    document.getElementById('asn-tindak-lanjut').value = '';
    hapusFotoAsnSementara();

    alert('Kegiatan Harian ASN berhasil disimpan!');
    await loadRiwayatKegiatanASN();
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

async function loadRiwayatKegiatanASN() {
    const container = document.getElementById('list-riwayat-asn');
    if (!container) return;

    const list = await db.kegiatan_asn.toArray();
    // Urutkan dari terbaru ke terlama
    list.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada catatan kegiatan harian ASN.</div>`;
        return;
    }

    container.innerHTML = list.map(k => `
        <div class="border-bottom py-2">
            <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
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
                <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="hapusKegiatanASN(${k.id})" title="Hapus">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

async function hapusKegiatanASN(id) {
    if (!confirm('Hapus catatan kegiatan ASN ini?')) return;
    await db.kegiatan_asn.delete(id);
    await loadRiwayatKegiatanASN();
}