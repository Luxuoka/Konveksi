<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    protected $fillable = [
        'code', 'name', 'division', 'position', 'phone', 'email',
        'address', 'join_date', 'salary_type', 'base_salary', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'join_date' => 'date:Y-m-d',
            'base_salary' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
