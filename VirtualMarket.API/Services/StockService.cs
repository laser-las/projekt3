using System.Globalization;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;

namespace VirtualMarket.API.Services;

public sealed record StockQuote(decimal Price, decimal Change, decimal ChangePercent, long Timestamp);

public class StockService
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromSeconds(10);
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly IMemoryCache _cache;

    public StockService(
        HttpClient httpClient,
        IConfiguration configuration,
        IMemoryCache cache)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _cache = cache;
    }

    public async Task<StockQuote> GetQuoteAsync(string symbol, CancellationToken cancellationToken = default)
    {
        string normalizedSymbol = symbol.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(normalizedSymbol))
            throw new ArgumentException("Aktiesymbol saknas.", nameof(symbol));

        return await _cache.GetOrCreateAsync($"finnhub-quote-{normalizedSymbol}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = CacheDuration;

            string? apiKey = _configuration["Finnhub:ApiKey"];
            if (string.IsNullOrWhiteSpace(apiKey))
                throw new InvalidOperationException(
                    "Finnhub API-nyckel saknas. Lägg till den som Finnhub:ApiKey i .NET User Secrets.");

            string url =
                "https://finnhub.io/api/v1/quote" +
                $"?symbol={Uri.EscapeDataString(normalizedSymbol)}";

            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.Add("X-Finnhub-Token", apiKey);

            using var response = await _httpClient.SendAsync(request, cancellationToken);
            response.EnsureSuccessStatusCode();

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
            var root = document.RootElement;

            decimal price = ReadDecimal(root, "c");
            decimal change = ReadDecimal(root, "d");
            decimal changePercent = ReadDecimal(root, "dp");
            long timestamp = root.TryGetProperty("t", out var timeElement) && timeElement.TryGetInt64(out long time)
                ? time
                : DateTimeOffset.UtcNow.ToUnixTimeSeconds();

            if (price <= 0)
                throw new InvalidDataException(
                    $"Finnhub gav ingen aktuell kurs för {normalizedSymbol}. Kontrollera symbolen eller API-nyckelns åtkomst.");

            return new StockQuote(price, change, changePercent, timestamp);
        }) ?? throw new InvalidOperationException("Kunde inte hämta aktiekursen.");
    }

    private static decimal ReadDecimal(JsonElement root, string propertyName)
    {
        if (!root.TryGetProperty(propertyName, out var value))
            return 0;

        if (value.ValueKind == JsonValueKind.Number && value.TryGetDecimal(out var number))
            return number;

        return value.ValueKind == JsonValueKind.String &&
               decimal.TryParse(value.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out number)
            ? number
            : 0;
    }
}