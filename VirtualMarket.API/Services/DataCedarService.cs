
using System.Text.Json;

namespace VirtualMarket.API.Services;

public class DataCedarService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;

    public DataCedarService(
        HttpClient httpClient,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _configuration = configuration;
    }

    private void AddApiKey()
    {
        string apiKey = _configuration["DataCedar:ApiKey"]
            ?? throw new Exception("DataCedar API-nyckel saknas.");

        _httpClient.DefaultRequestHeaders.Remove("X-API-Key");
        _httpClient.DefaultRequestHeaders.Add("X-API-Key", apiKey);
    }

    public async Task<JsonDocument> SearchAsync(string query)
    {
        AddApiKey();

        string url =
            "https://api.datacedar.com/v3/search" +
            $"?q={Uri.EscapeDataString(query)}&country=SE";

        var response = await _httpClient.GetAsync(url);
        string content = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            throw new Exception(
                $"DataCedar svarade med status {(int)response.StatusCode}: {content}"
            );
        }

        return JsonDocument.Parse(content);
    }

    public async Task<JsonDocument> GetDailyBarsAsync(string sid)
    {
        AddApiKey();

        string from = DateTime.UtcNow.AddYears(-1)
            .ToString("yyyy-MM-dd");

        string url =
            "https://api.datacedar.com/v3/stocks/" +
            $"{Uri.EscapeDataString(sid)}/bars" +
            $"?timeframe=1d&from={from}&order=asc";

        var response = await _httpClient.GetAsync(url);
        string content = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            throw new Exception(
                $"DataCedar svarade med status {(int)response.StatusCode}: {content}"
            );
        }

        return JsonDocument.Parse(content);
    }

    public async Task<List<JsonElement>> GetSwedishStocksAsync()
    {
        AddApiKey();

        var stocks = new List<JsonElement>();
        string? cursor = null;

        do
        {
            string url =
                "https://api.datacedar.com/v3/stocks/assets" +
                "?country=SE" +
                "&exchange=nasdaq-stockholm" +
                "&asset_class=equity" +
                "&status=active" +
                "&limit=1000";

            if (!string.IsNullOrEmpty(cursor))
            {
                url += $"&cursor={Uri.EscapeDataString(cursor)}";
            }

            var response = await _httpClient.GetAsync(url);
            string content = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                throw new Exception(
                    $"DataCedar svarade med status {(int)response.StatusCode}: {content}"
                );
            }

            using var document = JsonDocument.Parse(content);

            if (document.RootElement.TryGetProperty("data", out var data))
            {
                foreach (var stock in data.EnumerateArray())
                {
                    stocks.Add(stock.Clone());
                }
            }

            cursor = null;

            if (document.RootElement.TryGetProperty(
                "pagination", out var pagination))
            {
                if (pagination.TryGetProperty(
                    "next_cursor", out var nextCursor) &&
                    nextCursor.ValueKind == JsonValueKind.String)
                {
                    cursor = nextCursor.GetString();
                }
            }

        } while (!string.IsNullOrEmpty(cursor));

        return stocks;
    }
}
