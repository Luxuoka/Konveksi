<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('packing_lists', function (Blueprint $table) {
            $table->id();
            $table->string('packing_number')->unique();
            $table->foreignId('sales_order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('packed_by')->nullable()->constrained('employees')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('packing_date');
            $table->integer('total_boxes')->default(1);
            $table->integer('total_qty')->default(0);
            $table->decimal('total_weight_kg', 10, 2)->default(0);
            $table->string('dimensions')->nullable();
            $table->string('status')->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('packing_list_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('packing_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('sales_order_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('item_name');
            $table->string('size_label')->nullable();
            $table->integer('box_no')->default(1);
            $table->integer('qty')->default(1);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('delivery_orders', function (Blueprint $table) {
            $table->id();
            $table->string('do_number')->unique();
            $table->string('surat_jalan_number')->unique()->nullable();
            $table->foreignId('sales_order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('packing_list_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('ship_date');
            $table->date('estimated_arrival')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->string('recipient_name');
            $table->string('recipient_phone')->nullable();
            $table->text('shipping_address');
            $table->string('courier')->nullable();
            $table->string('driver_name')->nullable();
            $table->string('tracking_number')->nullable();
            $table->decimal('shipping_cost', 15, 2)->default(0);
            $table->string('status')->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'ship_date']);
        });

        Schema::create('delivery_tracking_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status');
            $table->string('location')->nullable();
            $table->text('description');
            $table->string('recipient_received_by')->nullable();
            $table->dateTime('event_time');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_tracking_events');
        Schema::dropIfExists('delivery_orders');
        Schema::dropIfExists('packing_list_items');
        Schema::dropIfExists('packing_lists');
    }
};
