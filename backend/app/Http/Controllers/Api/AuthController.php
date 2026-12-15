<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\Facades\JWTAuth;
use Exception;

class AuthController extends Controller
{
    // LOGIN
    public function login(
        Request $request,
        ActivityLogService $activityLogService
    ) {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password salah.'
            ], 401);
        }

        if (!$user->status) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak aktif.'
            ], 403);
        }

        $token = JWTAuth::fromUser($user);

        // Mencatat aktivitas login
        $activityLogService->log(
            $request,
            $user,
            'login',
            'Pengguna berhasil login.'
        );

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'data' => [
                'user' => $user,
                'token' => $token,
                'token_type' => 'bearer',
            ]
        ], 200);
    }

    // GET DATA USER YANG SEDANG LOGIN
    public function me()
    {
        try {
            $user = JWTAuth::parseToken()->authenticate();

            return response()->json([
                'success' => true,
                'data' => $user
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Token tidak valid atau sudah kedaluwarsa.'
            ], 401);
        }
    }

    // LOGOUT
    public function logout(
        Request $request,
        ActivityLogService $activityLogService
    ) {
        try {
            $user = JWTAuth::parseToken()->authenticate();

            JWTAuth::invalidate(JWTAuth::getToken());

            // Mencatat aktivitas logout
            $activityLogService->log(
                $request,
                $user,
                'logout',
                'Pengguna berhasil logout.'
            );

            return response()->json([
                'success' => true,
                'message' => 'Logout berhasil.'
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal melakukan logout.'
            ], 500);
        }
    }

    // REFRESH TOKEN
    public function refresh(
        Request $request,
        ActivityLogService $activityLogService
    ) {
        try {
            $user = JWTAuth::parseToken()->authenticate();

            $token = JWTAuth::parseToken()->refresh();

            // Mencatat aktivitas refresh token
            $activityLogService->log(
                $request,
                $user,
                'refresh',
                'Token autentikasi berhasil diperbarui.'
            );

            return response()->json([
                'success' => true,
                'message' => 'Token berhasil diperbarui.',
                'data' => [
                    'token' => $token,
                    'token_type' => 'bearer',
                ]
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal memperbarui token.'
            ], 401);
        }
    }
}
