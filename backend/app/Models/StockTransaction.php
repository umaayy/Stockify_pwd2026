<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockTransaction extends Model
{
    protected $table = 'stock_transactions';

    // Tabel hanya memiliki created_at, tanpa updated_at.
    // Timestamp dibuat otomatis oleh database.
    public $timestamps = false;

    protected $fillable = [
        'item_id',
        'user_id',
        'jenis_transaksi',
        'jumlah',
        'keterangan',
    ];

    protected function casts(): array
    {
        return [
            'item_id' => 'integer',
            'user_id' => 'integer',
            'jumlah' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    // Transaksi dimiliki oleh satu barang.
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class, 'item_id', 'id');
    }

    // Transaksi dilakukan oleh satu pengguna.
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }
}
