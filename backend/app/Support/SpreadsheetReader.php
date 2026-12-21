<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

class SpreadsheetReader
{
    /**
     * Baca sheet pertama (xlsx/xls/csv) menjadi [nomorBarisExcel => [field => nilai]].
     * $aliases: field => daftar header yang diterima (dinormalisasi: huruf kecil, non-alfanumerik dibuang).
     * $dateFields: field tanggal; sel numerik diperlakukan sebagai serial tanggal Excel.
     */
    public static function toRows(UploadedFile $file, array $aliases, array $dateFields = []): array
    {
        $spreadsheet = IOFactory::load($file->getRealPath());
        $rows = $spreadsheet->getSheet(0)->toArray(null, true, false, true);

        $headerMap = []; // kolom (huruf) => field
        foreach ($aliases as $field => $names) {
            foreach ($names as $name) {
                $headerMap[self::normalize((string) $name)] = $field;
            }
        }

        $columns = [];
        foreach ($rows[1] ?? [] as $col => $header) {
            $field = $headerMap[self::normalize((string) ($header ?? ''))] ?? null;
            if ($field) {
                $columns[$col] = $field;
            }
        }

        if (! $columns) {
            throw new \InvalidArgumentException('Header tidak dikenali. Gunakan template yang disediakan.');
        }

        $result = [];
        foreach ($rows as $rowNumber => $row) {
            if ($rowNumber === 1) {
                continue;
            }

            $data = [];
            foreach ($columns as $col => $field) {
                $data[$field] = self::value($row[$col] ?? null, in_array($field, $dateFields, true));
            }

            $hasValue = collect($data)->contains(fn ($v) => $v !== null && $v !== '');
            if ($hasValue) {
                $result[$rowNumber] = $data;
            }
        }

        return $result;
    }

    private static function value($value, bool $isDate)
    {
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d');
        }

        if (is_string($value)) {
            $value = trim($value);
            if ($value === '') {
                return null;
            }
        }

        if ($isDate && is_string($value) && preg_match('/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/', $value, $m)) {
            $year = (int) $m[3];
            if ($year < 100) {
                $year += $year <= 30 ? 2000 : 1900;
            }

            return sprintf('%04d-%02d-%02d', $year, (int) $m[2], (int) $m[1]);
        }

        if ($isDate && is_numeric($value) && (float) $value > 20000) {
            return ExcelDate::excelToDateTimeObject((float) $value)->format('Y-m-d');
        }

        if (is_float($value) && floor($value) === $value) {
            $value = (int) $value;
        }

        return $value;
    }

    private static function normalize(string $header): string
    {
        return preg_replace('/[^a-z0-9]/', '', mb_strtolower(trim($header))) ?? '';
    }
}
