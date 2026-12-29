<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Item;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@stockify.com'],
            [
                'nama' => 'Administrator Stockify',
                'password' => 'password',
                'role' => 'admin',
                'status' => true,
                'token_version' => 1,
            ]
        );

        $category = Category::updateOrCreate(
            ['nama_kategori' => 'Alat Tulis'],
            ['deskripsi' => 'Perlengkapan alat tulis kantor']
        );

        Item::updateOrCreate(
            ['sku' => 'ATK-001'],
            [
                'category_id' => $category->id,
                'user_id' => $admin->id,
                'nama_barang' => 'Pulpen Hitam',
                'stok_saat_ini' => 25,
                'satuan' => 'pcs',
            ]
        );
    }
}
