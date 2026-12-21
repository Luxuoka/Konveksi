<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckModuleAccess
{
    public function handle(Request $request, Closure $next, string $module, string $action = 'view'): Response
    {
        $user = $request->user()?->loadMissing('role');

        if (! $user) {
            return redirect()->route('login');
        }

        if (! $user->is_active) {
            auth()->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('error', 'Akun Anda sedang dinonaktifkan.');
        }

        if (! $user->canAccess($module, $action)) {
            if ($request->expectsJson()) {
                abort(403, 'Anda tidak memiliki akses ke modul ini.');
            }

            return back()->with('error', 'Anda tidak memiliki izin akses untuk melakukan tindakan ini.');
        }

        return $next($request);
    }
}
