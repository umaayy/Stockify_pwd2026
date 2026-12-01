
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_transactions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('item_id');

            $table->foreignId('user_id');

            $table->enum('jenis_transaksi', ['masuk', 'keluar']);

            $table->integer('jumlah');

            $table->text('keterangan')->nullable();

            $table->timestamp('created_at')->useCurrent();

            $table->foreign('item_id', 'fk_stock_trans_item')
                ->references('id')
                ->on('items')
                ->cascadeOnDelete();

            $table->foreign('user_id', 'fk_stock_trans_user')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_transactions');
    }
};
