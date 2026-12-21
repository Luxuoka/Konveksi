<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Support\Facades\DB;

class DocumentNumber
{
    public static function generate(string $prefixKey, string $defaultPrefix, string $table, string $column, bool $withYearMonth = true, int $pad = 4): string
    {
        $prefix = strtoupper(trim((string) Setting::getValue($prefixKey, $defaultPrefix)));
        $segment = $withYearMonth ? $prefix.'-'.now()->format('Ym').'-' : $prefix.'-';

        $last = DB::table($table)
            ->where($column, 'like', $segment.'%')
            ->orderByDesc($column)
            ->value($column);

        $next = 1;
        if ($last) {
            $suffix = substr((string) $last, strlen($segment));
            if (is_numeric($suffix)) {
                $next = (int) $suffix + 1;
            }
        }

        return $segment.str_pad((string) $next, $pad, '0', STR_PAD_LEFT);
    }
}
