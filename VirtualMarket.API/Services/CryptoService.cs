
using System.Net.Http;
using System.Text.Json;

namespace VirtualMarket.API.Services;

public class CryptoService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;

    public CryptoService(
        HttpClient httpClient,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _configuration = configuration;
    }

    public async Task<JsonDocument> GetPricesAsync()
    {
        string apiKey = _configuration["CoinGecko:ApiKey"]
            ?? throw new Exception("CoinGecko API-nyckel saknas.");

        string url =
            "https://api.coingecko.com/api/v3/simple/price" +
            "?ids=bitcoin,ethereum,solana" +
            "&vs_currencies=usd,sek" +
            "&include_24hr_change=true";

        var request = new HttpRequestMessage(HttpMethod.Get, url);

        request.Headers.Add("x-cg-demo-api-key", apiKey);

        var response = await _httpClient.SendAsync(request);

        response.EnsureSuccessStatusCode();

        string content = await response.Content.ReadAsStringAsync();

        return JsonDocument.Parse(content);
    }
}
