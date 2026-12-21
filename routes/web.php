<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\Master\CustomerController;
use App\Http\Controllers\Master\EmployeeController;
use App\Http\Controllers\Master\MaterialController;
use App\Http\Controllers\Master\PrintingServiceController;
use App\Http\Controllers\Master\ProductController;
use App\Http\Controllers\Master\SizeController;
use App\Http\Controllers\Master\SupplierController;
use App\Http\Controllers\Master\UserRoleController;
use App\Http\Controllers\PackingController;
use App\Http\Controllers\ProductionController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SalesController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\ShippingController;
use App\Http\Controllers\WarehouseController;
use Illuminate\Support\Facades\Route;

// Guest auth routes
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
});

// Authenticated ERP routes
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // 1. Dasbor
    Route::get('/', [DashboardController::class, 'index'])
        ->middleware('module:dashboard,view')
        ->name('dashboard');

    // 2. Master Data
    Route::prefix('master')->name('master.')->middleware('module:master,view')->group(function () {
        Route::get('/customers', [CustomerController::class, 'index'])->name('customers.index');
        Route::post('/customers', [CustomerController::class, 'store'])->middleware('module:master,manage')->name('customers.store');
        Route::put('/customers/{customer}', [CustomerController::class, 'update'])->middleware('module:master,manage')->name('customers.update');
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])->middleware('module:master,manage')->name('customers.destroy');

        Route::get('/products', [ProductController::class, 'index'])->name('products.index');
        Route::post('/products', [ProductController::class, 'store'])->middleware('module:master,manage')->name('products.store');
        Route::post('/products/{product}', [ProductController::class, 'update'])->middleware('module:master,manage')->name('products.update');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->middleware('module:master,manage')->name('products.destroy');

        Route::get('/materials', [MaterialController::class, 'index'])->name('materials.index');
        Route::post('/materials', [MaterialController::class, 'store'])->middleware('module:master,manage')->name('materials.store');
        Route::put('/materials/{material}', [MaterialController::class, 'update'])->middleware('module:master,manage')->name('materials.update');
        Route::delete('/materials/{material}', [MaterialController::class, 'destroy'])->middleware('module:master,manage')->name('materials.destroy');

        Route::get('/printing-services', [PrintingServiceController::class, 'index'])->name('printing-services.index');
        Route::post('/printing-services', [PrintingServiceController::class, 'store'])->middleware('module:master,manage')->name('printing-services.store');
        Route::put('/printing-services/{printingService}', [PrintingServiceController::class, 'update'])->middleware('module:master,manage')->name('printing-services.update');
        Route::delete('/printing-services/{printingService}', [PrintingServiceController::class, 'destroy'])->middleware('module:master,manage')->name('printing-services.destroy');

        Route::get('/sizes', [SizeController::class, 'index'])->name('sizes.index');
        Route::post('/sizes', [SizeController::class, 'store'])->middleware('module:master,manage')->name('sizes.store');
        Route::post('/sizes/load-defaults', [SizeController::class, 'loadDefaults'])->middleware('module:master,manage')->name('sizes.load-defaults');
        Route::put('/sizes/{size}', [SizeController::class, 'update'])->middleware('module:master,manage')->name('sizes.update');
        Route::delete('/sizes/{size}', [SizeController::class, 'destroy'])->middleware('module:master,manage')->name('sizes.destroy');

        Route::get('/suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
        Route::post('/suppliers', [SupplierController::class, 'store'])->middleware('module:master,manage')->name('suppliers.store');
        Route::put('/suppliers/{supplier}', [SupplierController::class, 'update'])->middleware('module:master,manage')->name('suppliers.update');
        Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->middleware('module:master,manage')->name('suppliers.destroy');

        Route::get('/employees', [EmployeeController::class, 'index'])->name('employees.index');
        Route::post('/employees', [EmployeeController::class, 'store'])->middleware('module:master,manage')->name('employees.store');
        Route::put('/employees/{employee}', [EmployeeController::class, 'update'])->middleware('module:master,manage')->name('employees.update');
        Route::delete('/employees/{employee}', [EmployeeController::class, 'destroy'])->middleware('module:master,manage')->name('employees.destroy');

        Route::get('/users-roles', [UserRoleController::class, 'index'])->name('users-roles.index');
        Route::post('/users', [UserRoleController::class, 'storeUser'])->middleware('module:master,manage')->name('users.store');
        Route::put('/users/{user}', [UserRoleController::class, 'updateUser'])->middleware('module:master,manage')->name('users.update');
        Route::delete('/users/{user}', [UserRoleController::class, 'destroyUser'])->middleware('module:master,manage')->name('users.destroy');
        Route::post('/roles', [UserRoleController::class, 'storeRole'])->middleware('module:master,manage')->name('roles.store');
        Route::put('/roles/{role}', [UserRoleController::class, 'updateRole'])->middleware('module:master,manage')->name('roles.update');
        Route::delete('/roles/{role}', [UserRoleController::class, 'destroyRole'])->middleware('module:master,manage')->name('roles.destroy');
    });

    // 3. Sales
    Route::prefix('sales')->name('sales.')->middleware('module:sales,view')->group(function () {
        Route::get('/orders', [SalesController::class, 'ordersIndex'])->name('orders.index');
        Route::get('/orders/create', [SalesController::class, 'ordersCreate'])->middleware('module:sales,manage')->name('orders.create');
        Route::post('/orders', [SalesController::class, 'ordersStore'])->middleware('module:sales,manage')->name('orders.store');
        Route::get('/orders/{order}', [SalesController::class, 'ordersShow'])->name('orders.show');
        Route::get('/orders/{order}/edit', [SalesController::class, 'ordersEdit'])->middleware('module:sales,manage')->name('orders.edit');
        Route::put('/orders/{order}', [SalesController::class, 'ordersUpdate'])->middleware('module:sales,manage')->name('orders.update');
        Route::patch('/orders/{order}/status', [SalesController::class, 'ordersStatus'])->middleware('module:sales,manage')->name('orders.status');
        Route::post('/orders/{order}/send-to-production', [SalesController::class, 'ordersSendToProduction'])->middleware('module:sales,manage')->name('orders.send-production');
        Route::get('/orders/{order}/print', [SalesController::class, 'ordersPrint'])->name('orders.print');
        Route::delete('/orders/{order}', [SalesController::class, 'ordersDestroy'])->middleware('module:sales,manage')->name('orders.destroy');

        Route::get('/mockups', [SalesController::class, 'mockupsIndex'])->name('mockups.index');
        Route::post('/mockups', [SalesController::class, 'mockupsStore'])->middleware('module:sales,manage')->name('mockups.store');
        Route::patch('/mockups/{mockup}/status', [SalesController::class, 'mockupsUpdateStatus'])->middleware('module:sales,manage')->name('mockups.status');
        Route::delete('/mockups/{mockup}', [SalesController::class, 'mockupsDestroy'])->middleware('module:sales,manage')->name('mockups.destroy');

        Route::get('/payments', [SalesController::class, 'paymentsIndex'])->name('payments.index');
        Route::post('/payments', [SalesController::class, 'paymentsStore'])->middleware('module:sales,manage')->name('payments.store');
        Route::patch('/payments/{payment}/status', [SalesController::class, 'paymentsUpdateStatus'])->middleware('module:sales,manage')->name('payments.status');
        Route::delete('/payments/{payment}', [SalesController::class, 'paymentsDestroy'])->middleware('module:sales,manage')->name('payments.destroy');

        Route::get('/customers', [CustomerController::class, 'index'])->name('customers.index');
        Route::post('/customers', [CustomerController::class, 'store'])->middleware('module:sales,manage')->name('customers.store');
        Route::put('/customers/{customer}', [CustomerController::class, 'update'])->middleware('module:sales,manage')->name('customers.update');
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])->middleware('module:sales,manage')->name('customers.destroy');
    });

    // 4. Produksi
    Route::prefix('production')->name('production.')->middleware('module:production,view')->group(function () {
        Route::get('/', [ProductionController::class, 'index'])->name('index');
        Route::post('/', [ProductionController::class, 'store'])->middleware('module:production,manage')->name('store');
        Route::put('/{productionOrder}', [ProductionController::class, 'update'])->middleware('module:production,manage')->name('update');
        Route::delete('/{productionOrder}', [ProductionController::class, 'destroy'])->middleware('module:production,manage')->name('destroy');
        Route::get('/spk/{productionOrder}/print', [ProductionController::class, 'printSpk'])->name('print');
        Route::post('/{productionOrder}/start', [ProductionController::class, 'startStage'])->middleware('module:production,manage')->name('start');
        Route::post('/{productionOrder}/complete', [ProductionController::class, 'completeStage'])->middleware('module:production,manage')->name('complete');
        Route::post('/{productionOrder}/rework', [ProductionController::class, 'sendToRework'])->middleware('module:production,manage')->name('rework');
        Route::post('/{productionOrder}/rework/complete', [ProductionController::class, 'completeRework'])->middleware('module:production,manage')->name('rework.complete');
        Route::get('/stage/{stage}', [ProductionController::class, 'stage'])->name('stage');
    });

    // 5. Gudang
    Route::prefix('warehouse')->name('warehouse.')->middleware('module:warehouse,view')->group(function () {
        Route::get('/materials', [WarehouseController::class, 'materials'])->name('materials');
        Route::post('/materials/stock-in', [WarehouseController::class, 'stockIn'])->middleware('module:warehouse,manage')->name('materials.stock-in');
        Route::post('/materials/adjust', [WarehouseController::class, 'adjustStock'])->middleware('module:warehouse,manage')->name('materials.adjust');

        Route::get('/usages', [WarehouseController::class, 'usages'])->name('usages');
        Route::post('/usages', [WarehouseController::class, 'storeUsage'])->middleware('module:warehouse,manage')->name('usages.store');
        Route::delete('/usages/{usage}', [WarehouseController::class, 'destroyUsage'])->middleware('module:warehouse,manage')->name('usages.destroy');

        Route::get('/finished-goods', [WarehouseController::class, 'finishedGoods'])->name('finished-goods');
        Route::post('/finished-goods', [WarehouseController::class, 'storeFinishedGood'])->middleware('module:warehouse,manage')->name('finished-goods.store');
        Route::post('/finished-goods/{finishedGood}/dispatch', [WarehouseController::class, 'adjustFinishedGood'])->middleware('module:warehouse,manage')->name('finished-goods.dispatch');

        Route::get('/mutations', [WarehouseController::class, 'mutations'])->name('mutations');
    });

    // 6. Packing
    Route::prefix('packing')->name('packing.')->middleware('module:packing,view')->group(function () {
        Route::get('/', [PackingController::class, 'index'])->name('index');
        Route::post('/', [PackingController::class, 'store'])->middleware('module:packing,manage')->name('store');
        Route::patch('/{packingList}/status', [PackingController::class, 'updateStatus'])->middleware('module:packing,manage')->name('status');
        Route::get('/{packingList}/print', [PackingController::class, 'print'])->name('print');
        Route::delete('/{packingList}', [PackingController::class, 'destroy'])->middleware('module:packing,manage')->name('destroy');
    });

    // 7. Pengiriman
    Route::prefix('shipping')->name('shipping.')->middleware('module:shipping,view')->group(function () {
        Route::get('/delivery-orders', [ShippingController::class, 'deliveryOrders'])->name('delivery-orders');
        Route::post('/delivery-orders', [ShippingController::class, 'storeDeliveryOrder'])->middleware('module:shipping,manage')->name('delivery-orders.store');
        Route::patch('/delivery-orders/{deliveryOrder}/status', [ShippingController::class, 'updateDeliveryStatus'])->middleware('module:shipping,manage')->name('delivery-orders.status');
        Route::delete('/delivery-orders/{deliveryOrder}', [ShippingController::class, 'destroyDeliveryOrder'])->middleware('module:shipping,manage')->name('delivery-orders.destroy');

        Route::get('/surat-jalan', [ShippingController::class, 'suratJalan'])->name('surat-jalan');
        Route::get('/surat-jalan/{deliveryOrder}/print', [ShippingController::class, 'printSuratJalan'])->name('surat-jalan.print');

        Route::get('/tracking', [ShippingController::class, 'tracking'])->name('tracking');
        Route::post('/tracking/{deliveryOrder}/events', [ShippingController::class, 'storeTrackingEvent'])->middleware('module:shipping,manage')->name('tracking.events.store');
    });

    // 8. Keuangan
    Route::prefix('finance')->name('finance.')->middleware('module:finance,view')->group(function () {
        Route::get('/income', [FinanceController::class, 'income'])->name('income');
        Route::get('/receivables', [FinanceController::class, 'receivables'])->name('receivables');
        Route::get('/cogs', [FinanceController::class, 'cogs'])->name('cogs');
        Route::post('/cogs', [FinanceController::class, 'storeCost'])->middleware('module:finance,manage')->name('cogs.store');
        Route::delete('/cogs/{cost}', [FinanceController::class, 'destroyCost'])->middleware('module:finance,manage')->name('cogs.destroy');
        Route::get('/payments', [FinanceController::class, 'payments'])->name('payments');
        Route::post('/transactions', [FinanceController::class, 'storeTransaction'])->middleware('module:finance,manage')->name('transactions.store');
        Route::delete('/transactions/{transaction}', [FinanceController::class, 'destroyTransaction'])->middleware('module:finance,manage')->name('transactions.destroy');
        Route::get('/profit-loss', [FinanceController::class, 'profitLoss'])->name('profit-loss');
    });

    // 9. Laporan
    Route::prefix('reports')->name('reports.')->middleware('module:reports,view')->group(function () {
        Route::get('/', [ReportController::class, 'index'])->name('index');
        Route::get('/export', [ReportController::class, 'export'])->name('export');
    });

    // 10. Kalender
    Route::prefix('calendar')->name('calendar.')->middleware('module:calendar,view')->group(function () {
        Route::get('/', [CalendarController::class, 'index'])->name('index');
        Route::post('/events', [CalendarController::class, 'store'])->middleware('module:calendar,manage')->name('events.store');
        Route::delete('/events/{event}', [CalendarController::class, 'destroy'])->middleware('module:calendar,manage')->name('events.destroy');
    });

    // 11. Pengaturan
    Route::prefix('settings')->name('settings.')->middleware('module:settings,view')->group(function () {
        Route::get('/', [SettingController::class, 'index'])->name('index');
        Route::post('/company', [SettingController::class, 'updateCompany'])->middleware('module:settings,manage')->name('company');
        Route::post('/documents', [SettingController::class, 'updateDocuments'])->middleware('module:settings,manage')->name('documents');
        Route::post('/account', [SettingController::class, 'updateAccount'])->name('account');
    });
});
