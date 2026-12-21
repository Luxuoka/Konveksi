<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Material;
use App\Models\ProductionOrder;
use App\Models\Role;
use App\Models\SalesOrder;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KonveksiErpTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/')->assertRedirect('/login');
        $this->get('/login')->assertOk();
    }

    public function test_admin_can_login_and_access_all_12_module_pages(): void
    {
        $this->post('/login', [
            'email' => 'admin@konveksi.local',
            'password' => 'password',
        ])->assertRedirect('/');

        $urls = [
            '/',
            '/master/customers',
            '/master/products',
            '/master/materials',
            '/master/printing-services',
            '/master/sizes',
            '/master/suppliers',
            '/master/employees',
            '/master/users-roles',
            '/sales/orders',
            '/sales/orders/create',
            '/sales/mockups',
            '/sales/payments',
            '/sales/customers',
            '/production',
            '/production/stage/printing',
            '/production/stage/press',
            '/production/stage/cutting',
            '/production/stage/sewing',
            '/production/stage/finishing',
            '/production/stage/qc',
            '/production/stage/rework',
            '/warehouse/materials',
            '/warehouse/usages',
            '/warehouse/finished-goods',
            '/warehouse/mutations',
            '/packing',
            '/shipping/delivery-orders',
            '/shipping/surat-jalan',
            '/shipping/tracking',
            '/finance/income',
            '/finance/receivables',
            '/finance/cogs',
            '/finance/payments',
            '/finance/profit-loss',
            '/reports',
            '/reports?tab=production',
            '/reports?tab=warehouse',
            '/reports?tab=shipping',
            '/reports?tab=finance',
            '/calendar',
            '/settings',
        ];

        foreach ($urls as $url) {
            $this->get($url)->assertOk();
        }
    }

    public function test_end_to_end_konveksi_workflow_syncs_across_modules(): void
    {
        $admin = User::query()->where('email', 'admin@konveksi.local')->firstOrFail();
        $this->actingAs($admin);

        // 1. Create Customer & Material
        $this->post('/master/customers', [
            'name' => 'Tim Futsal Garuda',
            'phone' => '08123456789',
            'type' => 'corporate',
            'is_active' => true,
        ])->assertRedirect();

        $customer = Customer::query()->firstOrFail();

        $this->post('/master/materials', [
            'name' => 'Kain Dryfit Milano',
            'category' => 'Kain',
            'unit' => 'meter',
            'current_stock' => 0,
            'min_stock' => 10,
            'unit_cost' => 35000,
        ])->assertRedirect();

        $material = Material::query()->firstOrFail();

        // 2. Warehouse Stock In
        $this->post('/warehouse/materials/stock-in', [
            'material_id' => $material->id,
            'qty' => 100,
            'unit_cost' => 35000,
            'mutation_date' => now()->toDateString(),
            'record_expense' => true,
            'payment_method' => 'transfer',
        ])->assertRedirect();

        $this->assertEquals(100.0, (float) $material->fresh()->current_stock);

        // 3. Create Sales Order
        $this->post('/sales/orders', [
            'customer_id' => $customer->id,
            'order_date' => now()->toDateString(),
            'due_date' => now()->addDays(7)->toDateString(),
            'priority' => 'urgent',
            'service_type' => 'full_order',
            'items' => [
                [
                    'item_name' => 'Jersey Futsal Fullprint',
                    'size_breakdown' => ['M' => 10, 'L' => 10],
                    'qty' => 20,
                    'unit' => 'pcs',
                    'unit_price' => 120000,
                ],
            ],
        ])->assertRedirect();

        $order = SalesOrder::query()->firstOrFail();
        $this->assertEquals(2400000.0, (float) $order->total_amount);

        // 4. Record DP Payment -> syncs paid_amount + FinanceTransaction income
        $this->post('/sales/payments', [
            'sales_order_id' => $order->id,
            'payment_date' => now()->toDateString(),
            'payment_type' => 'dp',
            'amount' => 1000000,
            'method' => 'transfer',
            'status' => 'verified',
        ])->assertRedirect();

        $this->assertEquals(1000000.0, (float) $order->fresh()->paid_amount);
        $this->assertEquals('partial', $order->fresh()->payment_status);

        $this->assertDatabaseHas('finance_transactions', [
            'type' => 'income',
            'amount' => 1000000,
            'sales_order_id' => $order->id,
        ]);

        // 5. Send to Production -> SPK created
        $this->post("/sales/orders/{$order->id}/send-to-production", [
            'initial_stage' => 'printing',
        ])->assertRedirect();

        $spk = ProductionOrder::query()->firstOrFail();
        $this->assertEquals('printing', $spk->current_stage);

        // 6. Material Usage -> deducts stock + adds HPP cost
        $this->post('/warehouse/usages', [
            'material_id' => $material->id,
            'production_order_id' => $spk->id,
            'usage_date' => now()->toDateString(),
            'qty' => 25,
        ])->assertRedirect();

        $this->assertEquals(75.0, (float) $material->fresh()->current_stock);
        $this->assertDatabaseHas('production_costs', [
            'production_order_id' => $spk->id,
            'cost_type' => 'material',
            'total_cost' => 875000,
        ]);

        // 7. Complete through QC -> creates Finished Goods automatically
        $this->post("/production/{$spk->id}/complete", ['qty_ok' => 20, 'next_stage' => 'qc'])->assertRedirect();
        $this->assertEquals('qc', $spk->fresh()->current_stage);

        $this->post("/production/{$spk->id}/complete", ['qty_ok' => 20, 'next_stage' => 'completed'])->assertRedirect();
        $this->assertEquals('completed', $spk->fresh()->status);
        $this->assertEquals('qc_passed', $order->fresh()->status);
        $this->assertDatabaseHas('finished_goods', [
            'production_order_id' => $spk->id,
            'qty_available' => 20,
        ]);

        // 8. Export CSV works cleanly
        $this->get('/reports/export?tab=sales')->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');

        // 9. Logout works
        $this->post('/logout')->assertRedirect('/login');
        $this->assertGuest();
    }

    public function test_role_based_access_blocks_unauthorized_modules(): void
    {
        $prodRole = Role::query()->where('slug', 'produksi')->firstOrFail();
        $operator = User::query()->create([
            'role_id' => $prodRole->id,
            'name' => 'Operator Test',
            'email' => 'operator@konveksi.local',
            'password' => 'secret123',
            'is_active' => true,
        ]);

        $this->actingAs($operator);
        $this->get('/production')->assertOk();
        $this->get('/finance/profit-loss')->assertRedirect();
        $this->get('/settings')->assertRedirect();
    }
}
