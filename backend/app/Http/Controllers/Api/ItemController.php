<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ItemController extends Controller
{
    // Menampilkan semua data barang
    public function index()
    {
        $items = Item::with(['category', 'user'])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data barang berhasil ditampilkan.',
            'data' => $items
        ], 200);
    }

    // Menambahkan data barang
    public function store(
        Request $request,
        ActivityLogService $activityLogService
    ) {
        $validator = Validator::make($request->all(), [
            'category_id' => 'required|exists:categories,id',
            'nama_barang' => 'required|string|max:255',
            'sku' => 'required|string|max:255|unique:items,sku',
            'stok_saat_ini' => 'sometimes|integer|min:0',
            'satuan' => 'required|string|max:50',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();

        $item = Item::create([
            'category_id' => $data['category_id'],
            'nama_barang' => $data['nama_barang'],
            'sku' => $data['sku'],
            'stok_saat_ini' => $data['stok_saat_ini'] ?? 0,
            'satuan' => $data['satuan'],
            'user_id' => $request->user()->id,
        ]);

        $activityLogService->log(
            $request,
            $request->user(),
            'create_item',
            'Menambahkan barang: ' . $item->nama_barang
        );

        return response()->json([
            'success' => true,
            'message' => 'Barang berhasil ditambahkan.',
            'data' => $item->load(['category', 'user'])
        ], 201);
    }

    // Menampilkan detail barang
    public function show(string $id)
    {
        $item = Item::with(['category', 'user'])->find($id);

        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Barang tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail barang berhasil ditampilkan.',
            'data' => $item
        ], 200);
    }

    // Mengubah data barang
    public function update(
        Request $request,
        string $id,
        ActivityLogService $activityLogService
    ) {
        $item = Item::find($id);

        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Barang tidak ditemukan.'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'category_id' => 'sometimes|required|exists:categories,id',
            'nama_barang' => 'sometimes|required|string|max:255',
            'sku' => 'sometimes|required|string|max:255|unique:items,sku,' . $id,
            'stok_saat_ini' => 'sometimes|required|integer|min:0',
            'satuan' => 'sometimes|required|string|max:50',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $item->update($validator->validated());

        $activityLogService->log(
            $request,
            $request->user(),
            'update_item',
            'Memperbarui barang: ' . $item->nama_barang
        );

        return response()->json([
            'success' => true,
            'message' => 'Barang berhasil diperbarui.',
            'data' => $item->fresh(['category', 'user'])
        ], 200);
    }

    // Menghapus data barang
    public function destroy(
        Request $request,
        string $id,
        ActivityLogService $activityLogService
    ) {
        $item = Item::find($id);

        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Barang tidak ditemukan.'
            ], 404);
        }

        if ($item->stockTransactions()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Barang tidak dapat dihapus karena memiliki riwayat transaksi stok.'
            ], 409);
        }

        DB::transaction(function () use (
            $item,
            $request,
            $activityLogService
        ) {
            $namaBarang = $item->nama_barang;

            $activityLogService->log(
                $request,
                $request->user(),
                'delete_item',
                'Menghapus barang: ' . $namaBarang
            );

            $item->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Barang berhasil dihapus.'
        ], 200);
    }
}
