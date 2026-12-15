<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;

class ActivityLogController extends Controller
{
    // Menampilkan semua riwayat aktivitas
    public function index()
    {
        $logs = ActivityLog::with('user')
            ->latest('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Riwayat aktivitas berhasil ditampilkan.',
            'data' => $logs
        ], 200);
    }

    // Menampilkan detail aktivitas
    public function show(string $id)
    {
        $log = ActivityLog::with('user')->find($id);

        if (!$log) {
            return response()->json([
                'success' => false,
                'message' => 'Aktivitas tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail aktivitas berhasil ditampilkan.',
            'data' => $log
        ], 200);
    }
}
