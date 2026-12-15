<?php

namespace App\Models;

use App\Models\Item;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    protected $table = 'categories';

    protected $fillable = [
        'nama_kategori',
        'deskripsi',
    ];

    protected function casts(): array
    {
        return [
            'deskripsi' => 'string',
        ];
    }

    // Satu kategori memiliki banyak barang
    public function items(): HasMany
    {
        return $this->hasMany(Item::class, 'category_id');
    }
}
