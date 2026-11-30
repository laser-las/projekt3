
using System.Text.Json;

namespace VirtualMarket.API.Services;

public class StockService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;

    public StockService(
        HttpClient httpClient,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _configuration = configuration;
    }

    public async Task<JsonElement> GetQuoteAsync(string symbol)
    {
        string apiKey = _configuration["AlphaVantage:ApiKey"]
            ?? throw new Exception("Alpha Vantage API-nyckel saknas.");

        string url =
            "https://www.alphavantage.co/query" +
            $"?function=GLOBAL_QUOTE&symbol={Uri.EscapeDataString(symbol)}" +
            $"&apikey={Uri.EscapeDataString(apiKey)}";

        var response = await _httpClient.GetAsync(url);

        response.EnsureSuccessStatusCode();

        string content = await response.Content.ReadAsStringAsync();

        using var document = JsonDocument.Parse(content);

        if (document.RootElement.TryGetProperty("Error Message", out _))
        {
            throw new Exception("Ogiltig aktiesymbol.");
        }

        if (document.RootElement.TryGetProperty("Note", out _) ||
            document.RootElement.TryGetProperty("Information", out _))
        {
            throw new Exception("API-gränsen har nåtts eller API:et begränsar anropet.");
        }

        if (!document.RootElement.TryGetProperty(
            "Global Quote", out var quote))
        {
            throw new Exception("Kunde inte hitta aktiekursen.");
        }

        return quote.Clone();
    }
}
