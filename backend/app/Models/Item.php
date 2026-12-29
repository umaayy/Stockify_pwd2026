<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Item extends Model
{
    protected $table = 'items';

    protected $fillable = [
        'category_id',
        'user_id',
        'nama_barang',
        'sku',
        'stok_saat_ini',
        'satuan',
    ];

    protected function casts(): array
    {
        return [
            'stok_saat_ini' => 'integer',
        ];
    }

    // Satu barang dimiliki oleh satu kategori
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    // Satu barang dibuat oleh satu user
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    // Satu barang memiliki banyak transaksi stok
    public function stockTransactions(): HasMany
    {
        return $this->hasMany(StockTransaction::class, 'item_id');
    }
}
