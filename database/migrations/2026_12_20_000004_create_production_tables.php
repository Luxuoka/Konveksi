<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('production_orders', function (Blueprint $table) {
            $table->id();
            $table->string('spk_number')->unique();
            $table->foreignId('sales_order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('employees')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->string('current_stage')->default('printing');
            $table->string('status')->default('queued');
            $table->string('priority')->default('normal');
            $table->integer('target_qty')->default(0);
            $table->integer('completed_qty')->default(0);
            $table->integer('reject_qty')->default(0);
            $table->integer('rework_qty')->default(0);
            $table->date('start_date')->nullable();
            $table->date('due_date')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['current_stage', 'status']);
            $table->index('due_date');
        });

        Schema::create('production_stage_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('production_order_id')->constrained()->cascadeOnDelete();
            $table->string('stage');
            $table->foreignId('operator_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status')->default('in_progress');
            $table->integer('qty_in')->default(0);
            $table->integer('qty_ok')->default(0);
            $table->integer('qty_reject')->default(0);
            $table->text('defect_reason')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['production_order_id', 'stage']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('production_stage_logs');
        Schema::dropIfExists('production_orders');
    }
};
