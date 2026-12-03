using System.Globalization;
using System.Text;

namespace MyGarden.Infrastructure.Seeding;

/// <summary>
/// Reads the catalogue CSV files: semicolon-separated, first non-empty line is the header,
/// decimal point (not comma), no quoted fields. Empty lines are skipped.
/// </summary>
internal static class CsvParser
{
    public static IReadOnlyList<CsvRow> Parse(string fileName, string content)
    {
        var rows = new List<CsvRow>();
        string[]? header = null;
        var lines = content.Split('\n');

        for (var i = 0; i < lines.Length; i++)
        {
            // NFC: "ü" typed on a Mac can be two characters (u + ¨); make it one like everywhere else
            var line = lines[i].TrimStart('﻿').TrimEnd('\r').Normalize(NormalizationForm.FormC);
            if (string.IsNullOrWhiteSpace(line))
            {
                continue;
            }

            var cells = line.Split(';').Select(c => c.Trim()).ToArray();
            if (header is null)
            {
                header = cells;
                continue;
            }

            var row = new CsvRow(fileName, i + 1, header, cells);
            if (cells.Length != header.Length)
            {
                throw row.Error($"expected {header.Length} columns like the header, found {cells.Length}");
            }

            rows.Add(row);
        }

        return rows;
    }
}

/// <summary>One data line of a CSV file; every getter reports file, line and column on bad data.</summary>
internal sealed class CsvRow(string fileName, int lineNumber, string[] header, string[] cells)
{
    public string Text(string column)
    {
        var index = Array.IndexOf(header, column);
        if (index < 0)
        {
            throw Error($"column '{column}' is missing in the header");
        }

        var value = cells[index];
        return value.Length > 0 ? value : throw Error($"column '{column}' is empty");
    }

    public decimal Decimal(string column)
    {
        var text = Text(column);
        // Only a decimal point is allowed: "1,5" must fail instead of being read as 15
        return decimal.TryParse(text, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value)
            ? value
            : throw Error($"column '{column}': '{text}' is not a number (use a point, e.g. 1.5)");
    }

    public T Choice<T>(string column, IReadOnlyDictionary<string, T> allowed)
    {
        var text = Text(column);
        return allowed.TryGetValue(text, out var value)
            ? value
            : throw Error($"column '{column}': unknown value '{text}'. Allowed: {string.Join(", ", allowed.Keys)}");
    }

    public FormatException Error(string message) => new($"{fileName}, line {lineNumber}: {message}");
}
