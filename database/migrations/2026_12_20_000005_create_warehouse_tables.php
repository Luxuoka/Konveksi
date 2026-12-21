<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('material_usages', function (Blueprint $table) {
            $table->id();
            $table->string('usage_number')->unique();
            $table->foreignId('material_id')->constrained()->restrictOnDelete();
            $table->foreignId('production_order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('sales_order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('received_by')->nullable()->constrained('employees')->nullOnDelete();
            $table->date('usage_date');
            $table->decimal('qty', 12, 2);
            $table->decimal('unit_cost', 15, 2)->default(0);
            $table->decimal('total_cost', 15, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('usage_date');
        });

        Schema::create('finished_goods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('sales_order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('production_order_id')->nullable()->constrained()->nullOnDelete();
            $table->string('sku')->nullable();
            $table->string('item_name');
            $table->string('size_label')->nullable();
            $table->integer('qty_in')->default(0);
            $table->integer('qty_out')->default(0);
            $table->integer('qty_available')->default(0);
            $table->string('location')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('last_updated_at')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_mutations', function (Blueprint $table) {
            $table->id();
            $table->string('mutation_number')->unique();
            $table->string('item_type')->default('material');
            $table->foreignId('material_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('finished_good_id')->nullable()->constrained()->nullOnDelete();
            $table->string('direction');
            $table->string('reason')->default('other');
            $table->decimal('qty_before', 12, 2)->default(0);
            $table->decimal('qty_change', 12, 2)->default(0);
            $table->decimal('qty_after', 12, 2)->default(0);
            $table->decimal('unit_cost', 15, 2)->default(0);
            $table->string('reference_type')->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('reference_number')->nullable();
            $table->date('mutation_date');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['item_type', 'mutation_date']);
            $table->index(['direction', 'reason']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_mutations');
        Schema::dropIfExists('finished_goods');
        Schema::dropIfExists('material_usages');
    }
};
