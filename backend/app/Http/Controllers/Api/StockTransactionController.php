<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\StockTransaction;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class StockTransactionController extends Controller
{
    // Menampilkan semua riwayat transaksi
    public function index()
    {
        $transactions = StockTransaction::with(['item', 'user'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Riwayat transaksi berhasil ditampilkan.',
            'data' => $transactions
        ], 200);
    }

    // Menambahkan transaksi barang masuk atau keluar
    public function store(
        Request $request,
        ActivityLogService $activityLogService
    ) {
        $validator = Validator::make($request->all(), [
            'item_id' => 'required|exists:items,id',
            'jenis_transaksi' => 'required|in:masuk,keluar',
            'jumlah' => 'required|integer|min:1',
            'keterangan' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $validated = $validator->validated();

        $transaction = DB::transaction(function () use (
            $validated,
            $request,
            $activityLogService
        ) {
            // Mengunci data barang
            $item = Item::where('id', $validated['item_id'])
                ->lockForUpdate()
                ->firstOrFail();

            // Menghitung perubahan stok
            if ($validated['jenis_transaksi'] === 'masuk') {
                $item->stok_saat_ini += $validated['jumlah'];
            } else {
                if ($item->stok_saat_ini < $validated['jumlah']) {
                    throw ValidationException::withMessages([
                        'jumlah' => [
                            'Stok barang tidak mencukupi.'
                        ]
                    ]);
                }

                $item->stok_saat_ini -= $validated['jumlah'];
            }

            // Menyimpan perubahan stok
            $item->save();

            // Menyimpan transaksi
            $transaction = StockTransaction::create([
                'item_id' => $item->id,
                'user_id' => $request->user()->id,
                'jenis_transaksi' => $validated['jenis_transaksi'],
                'jumlah' => $validated['jumlah'],
                'keterangan' => $validated['keterangan'] ?? null,
            ]);

            // Mencatat aktivitas pengguna
            $activityLogService->log(
                $request,
                $request->user(),
                'stock_transaction',
                'Transaksi stok ' .
                $validated['jenis_transaksi'] .
                ' sebanyak ' .
                $validated['jumlah'] .
                ' ' .
                $item->satuan .
                ' untuk barang: ' .
                $item->nama_barang
            );

            return $transaction;
        });

        return response()->json([
            'success' => true,
            'message' => 'Transaksi berhasil dicatat.',
            'data' => $transaction->load(['item', 'user'])
        ], 201);
    }

    // Menampilkan detail transaksi
    public function show(string $id)
    {
        $transaction = StockTransaction::with(['item', 'user'])
            ->find($id);

        if (!$transaction) {
            return response()->json([
                'success' => false,
                'message' => 'Transaksi tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail transaksi berhasil ditampilkan.',
            'data' => $transaction
        ], 200);
    }
}
