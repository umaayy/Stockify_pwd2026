<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CategoryController extends Controller
{
    // Menampilkan semua kategori
    public function index()
    {
        $categories = Category::withCount('items')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data kategori berhasil ditampilkan.',
            'data' => $categories
        ], 200);
    }

    // Menambahkan kategori
    public function store(
        Request $request,
        ActivityLogService $activityLogService
    ) {
        $validator = Validator::make($request->all(), [
            'nama_kategori' => 'required|string|max:255|unique:categories,nama_kategori',
            'deskripsi' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $category = Category::create($validator->validated());

        $activityLogService->log(
            $request,
            $request->user(),
            'create_category',
            'Menambahkan kategori: ' . $category->nama_kategori
        );

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil ditambahkan.',
            'data' => $category
        ], 201);
    }

    // Menampilkan detail kategori
    public function show(string $id)
    {
        $category = Category::with('items')->find($id);

        if (!$category) {
            return response()->json([
                'success' => false,
                'message' => 'Kategori tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail kategori berhasil ditampilkan.',
            'data' => $category
        ], 200);
    }

    // Mengubah kategori
    public function update(
        Request $request,
        string $id,
        ActivityLogService $activityLogService
    ) {
        $category = Category::find($id);

        if (!$category) {
            return response()->json([
                'success' => false,
                'message' => 'Kategori tidak ditemukan.'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'nama_kategori' => 'sometimes|required|string|max:255|unique:categories,nama_kategori,' . $id,
            'deskripsi' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $category->update($validator->validated());

        $activityLogService->log(
            $request,
            $request->user(),
            'update_category',
            'Memperbarui kategori: ' . $category->nama_kategori
        );

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil diperbarui.',
            'data' => $category->fresh()
        ], 200);
    }

    // Menghapus kategori
    public function destroy(
        Request $request,
        string $id,
        ActivityLogService $activityLogService
    ) {
        $category = Category::find($id);

        if (!$category) {
            return response()->json([
                'success' => false,
                'message' => 'Kategori tidak ditemukan.'
            ], 404);
        }

        if ($category->items()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Kategori masih digunakan oleh barang.'
            ], 409);
        }

        DB::transaction(function () use (
            $category,
            $request,
            $activityLogService
        ) {
            $namaKategori = $category->nama_kategori;

            $activityLogService->log(
                $request,
                $request->user(),
                'delete_category',
                'Menghapus kategori: ' . $namaKategori
            );

            $category->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil dihapus.'
        ], 200);
    }
}
