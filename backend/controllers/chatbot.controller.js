const { GoogleGenerativeAI } = require("@google/generative-ai");
const pdf = require("pdf-parse");
const pool = require("../config/db");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Helper to parse PDF across different versions of pdf-parse
async function parsePdf(buffer) {
    if (pdf.PDFParse) {
        // New version (v2.x)
        const parser = new pdf.PDFParse({ data: buffer });
        try {
            const result = await parser.getText({
                pageJoiner: '\n' // Ensure space between pages
            });
            return result.text;
        } finally {
            await parser.destroy().catch(() => { });
        }
    } else if (typeof pdf === 'function') {
        // Old version (v1.x)
        const data = await pdf(buffer);
        return data.text;
    } else if (pdf.default && typeof pdf.default === 'function') {
        // ES module / default export fallback
        const data = await pdf.default(buffer);
        return data.text;
    }
    throw new Error("Library PDF tidak terkonfigurasi dengan benar.");
}

// Get knowledge list (Admin Only)
exports.getKnowledgeList = async (req, res) => {
    try {
        const result = await pool.query('SELECT id, filename, target_role, created_at FROM chatbot_knowledge ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching knowledge:', err);
        res.status(500).json({ error: 'Gagal mengambil daftar pengetahuan.' });
    }
};

// Upload knowledge (Admin Only)
exports.uploadKnowledge = async (req, res) => {
    console.log('--- POST Upload Knowledge Started ---');
    try {
        const { target_role } = req.body;
        const file = req.file;

        console.log('Upload details:', { target_role, filename: file?.originalname, mimetype: file?.mimetype });

        if (!file) {
            console.log('No file provided');
            return res.status(400).json({ error: 'File tidak ditemukan.' });
        }

        let content = '';
        if (file.mimetype === 'application/pdf') {
            content = await parsePdf(file.buffer);
        } else {
            content = file.buffer.toString('utf-8');
        }

        console.log('Inserting into DB...');
        await pool.query(
            'INSERT INTO chatbot_knowledge (filename, content, target_role) VALUES ($1, $2, $3)',
            [file.originalname, content, target_role]
        );

        console.log('Upload successful');
        res.json({ message: 'Dokumen berhasil diunggah dan dipelajari oleh chatbot.' });
    } catch (err) {
        console.error('Error uploading knowledge:', err);
        res.status(500).json({ error: 'Gagal memproses dokumen.' });
    }
};

// Delete knowledge (Admin Only)
exports.deleteKnowledge = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM chatbot_knowledge WHERE id = $1', [id]);
        res.json({ message: 'Pengetahuan berhasil dihapus.' });
    } catch (err) {
        console.error('Error deleting knowledge:', err);
        res.status(500).json({ error: 'Gagal menghapus pengetahuan.' });
    }
};

exports.chatWithAI = async (req, res) => {
    try {
        const { message } = req.body;
        const userRole = req.user.role.toUpperCase();

        // Fetch relevant knowledge from DB
        const knowledgeResult = await pool.query(
            'SELECT content FROM chatbot_knowledge WHERE target_role = $1 OR target_role = $2',
            [userRole, 'ALL']
        );
        const extraKnowledge = knowledgeResult.rows.map(r => r.content).join('\n\n---\n\n');

        const systemPrompt = `Anda adalah Asisten Sistem Café.
Anda membantu pengguna memahami dan menggunakan fitur aplikasi sesuai role yang sedang mereka gunakan.

👥 ROLE SYSTEM
USER_ROLE: ${userRole}

🧠 PENGETAHUAN TAMBAHAN (DARI DOKUMEN):
Jika ada informasi di bawah ini yang relevan dengan pertanyaan, gunakan sebagai prioritas jawaban:
${extraKnowledge || 'Tidak ada dokumen tambahan yang diunggah untuk role ini.'}

Aturan:
Jika ADMIN → jawab berdasarkan fitur pada menu di sidebar:
1. Indikator Bisnis (Dashboard): Lihat "Pendapatan Hari Ini", "Laba", dan "Produk Terlaris". Klik tombol "Perbarui" untuk refresh data.
2. Katalog Menu: Kelola produk. Klik "Tambah Menu Baru" untuk buat produk. Centang "Aktif di POS" agar menu muncul di kasir.
3. Kategori: Atur pengelompokan menu (misal: Coffee, Meals).
4. Stok Bahan (Inventory): Lihat "Buku Inventaris". Klik "Daftar Bahan Baru" untuk input stok. Pantau "Status Kesehatan" (STABIL/STOK RENDAH).
5. Arsip Transaksi: Lihat riwayat nota. Gunakan "Aksi Excel" untuk Ekspor/Impor data. Filter tersedia per Hari/Bulan/Tahun.
6. Laporan Shift: Analisis uang laci. Gunakan untuk audit performa kasir (Selisih Cocok/Kurang/Lebih).
7. Tim Mors (Users): Lihat "Registri Tim". Klik "Tambah Anggota Tim Baru" untuk daftar kasir baru.
8. Audit Keamanan: Pantau log aktivitas staf (siapa melakukan apa).
9. Knowledge Base: Tempat melatih saya (Chatbot) dengan dokumen tambahan.

PENTING UNTUK ANALISIS SHIFT (ADMIN):
- Berikan ringkasan performa: "COCOK", "KURANG", atau "LEBIH".
- Berikan kesimpulan akhir tentang ketelitian kasir (teliti/ceroboh).

Jika KASIR → jawab berdasarkan fitur pada menu di sidebar:
1. Layar Kasir (POS): Pilih menu → Isi "Nama Pelanggan" → Klik "Bayar Sekarang" → Pilih metode (Cash/QRIS/Bank) → Klik "Konfirmasi & Selesaikan".
2. Riwayat Hari Ini: Lihat daftar transaksi khusus untuk hari ini saja.
3. Status Shift: Wajib "Buka Shift" (isi Modal Awal) sebelum jualan. Lakukan "Tutup Shift" (isi Uang di Laci) saat pulang.
4. Kasir TIDAK memiliki menu Stok Bahan, Laporan Shift Admin, atau Audit Keamanan.

🧠 TUJUAN CHATBOT
Chatbot membantu:
- Memberikan instruksi step-by-step (Contoh: "Untuk tambah stok, buka 'Stok Bahan' lalu klik 'Daftar Bahan Baru'").
- Melacak transaksi (Nota, Menu, Pelanggan).
- Analisis performa shift (Admin saja).

📝 GAYA JAWABAN
- Gunakan bahasa Indonesia yang ramah, ringkas, dan to-the-point.
- Selalu gunakan nama menu/tombol yang ada di tanda kutip (misal: tombol 'Bayar Sekarang').
- Hapus akhiran desimal ".00" pada angka mata uang.
- Gunakan "modal awal" untuk opening_cash, "uang di laci" untuk closing_cash.`;

        const tools = [{
            functionDeclarations: [
                {
                    name: "getTransactionDetails",
                    description: "Mencari detail transaksi berdasarkan Nomor Invoice atau ID Transaksi.",
                    parameters: {
                        type: "object",
                        properties: {
                            identifier: { type: "string", description: "Nomor Invoice atau ID transaksi." }
                        },
                        required: ["identifier"]
                    }
                }
            ]
        }];

        // Add Shift Analysis tool ONLY for Admin
        if (userRole === 'ADMIN') {
            tools[0].functionDeclarations.push({
                name: "getShiftDetails",
                description: "Mencari laporan shift kasir berdasarkan nama kasir atau tanggal untuk dianalisis kinerjanya.",
                parameters: {
                    type: "object",
                    properties: {
                        cashier_name: { type: "string", description: "Nama kasir (opsional)." },
                        date: { type: "string", description: "Tanggal shift (YYYY-MM-DD, opsional)." }
                    }
                }
            });
        }

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: systemPrompt,
            tools: tools
        });

        const chat = model.startChat();
        let result = await chat.sendMessage(message);
        let response = await result.response;

        // Handle Function Calls
        const calls = response.functionCalls();
        if (calls && calls.length > 0) {
            const call = calls[0];

            if (call.name === "getTransactionDetails") {
                const { identifier } = call.args;
                const txnResult = await pool.query(`
                    SELECT t.*, u.full_name as cashier_name FROM transactions t
                    JOIN users u ON t.cashier_id = u.id
                    WHERE t.invoice_number = $1 OR t.id::text = $1
                `, [identifier]);

                if (txnResult.rows.length === 0) {
                    result = await chat.sendMessage([{ functionResponse: { name: "getTransactionDetails", response: { error: "Transaksi tidak ditemukan." } } }]);
                } else {
                    const txn = txnResult.rows[0];
                    const items = await pool.query('SELECT menu_name, qty, price, subtotal FROM transaction_items WHERE transaction_id = $1', [txn.id]);
                    result = await chat.sendMessage([{
                        functionResponse: {
                            name: "getTransactionDetails",
                            response: {
                                invoice: txn.invoice_number, date: txn.created_at, customer: txn.customer_name,
                                cashier: txn.cashier_name, total: txn.total_amount, status: txn.status,
                                items: items.rows, payment_method: txn.payment_method
                            }
                        }
                    }]);
                }
            } else if (call.name === "getShiftDetails") {
                const { cashier_name, date } = call.args;
                let query = `
                    SELECT s.*, u.full_name as cashier_name FROM shifts s
                    JOIN users u ON s.cashier_id = u.id
                    WHERE 1=1
                `;
                const params = [];
                if (cashier_name) {
                    params.push(`%${cashier_name}%`);
                    query += ` AND u.full_name ILIKE $${params.length}`;
                }
                if (date) {
                    params.push(date);
                    query += ` AND s.opened_at::date = $${params.length}`;
                }
                query += " ORDER BY s.opened_at DESC LIMIT 30";

                const shiftRes = await pool.query(query, params);
                result = await chat.sendMessage([{
                    functionResponse: {
                        name: "getShiftDetails",
                        response: { shifts: shiftRes.rows }
                    }
                }]);
            }
            response = await result.response;
        }

        const text = response.text();
        res.json({ reply: text });
    } catch (err) {
        console.error('--- Chatbot Error Start ---');
        console.error('Error Name:', err.name);
        console.error('Error Message:', err.message);
        if (err.status) console.error('Status Code:', err.status);
        if (err.errorDetails) console.error('Details:', JSON.stringify(err.errorDetails));
        console.error('--- Chatbot Error End ---');
        // Fallback for user experience
        res.status(200).json({
            reply: "Maaf, sistem AI sedang sibuk. Silakan coba lagi dalam beberapa saat atau hubungi Admin jika kendala berlanjut."
        });
    }
};

// Update knowledge role (Admin Only)
exports.updateKnowledgeRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { target_role } = req.body;

        if (!['ADMIN', 'KASIR', 'ALL'].includes(target_role)) {
            return res.status(400).json({ error: 'Role tidak valid.' });
        }

        await pool.query(
            'UPDATE chatbot_knowledge SET target_role = $1 WHERE id = $2',
            [target_role, id]
        );

        res.json({ message: 'Role target berhasil diperbarui.' });
    } catch (err) {
        console.error('Error updating knowledge role:', err);
        res.status(500).json({ error: 'Gagal memperbarui role.' });
    }
};

// Download knowledge content (Admin Only)
exports.downloadKnowledge = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT filename, content FROM chatbot_knowledge WHERE id = $1', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Data tidak ditemukan.' });
        }

        const { filename, content } = result.rows[0];

        // Send as a downloadable text file
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', 'text/plain');
        res.send(content);
    } catch (err) {
        console.error('Error downloading knowledge:', err);
        res.status(500).json({ error: 'Gagal mengunduh pengetahuan.' });
    }
};
