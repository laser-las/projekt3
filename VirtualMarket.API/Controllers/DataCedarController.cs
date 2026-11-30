
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;
using VirtualMarket.API.Services;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DataCedarController : ControllerBase
{
    private readonly DataCedarService _dataCedarService;

    public DataCedarController(DataCedarService dataCedarService)
    {
        _dataCedarService = dataCedarService;
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search(string query)
    {
        try
        {
            using var result =
                await _dataCedarService.SearchAsync(query);

            return Ok(result.RootElement.Clone());
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("bars")]
    public async Task<IActionResult> GetBars(string sid)
    {
        try
        {
            using var result =
                await _dataCedarService.GetDailyBarsAsync(sid);

            return Ok(result.RootElement.Clone());
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("stocks")]
    public async Task<IActionResult> GetStocks(string query)
    {
        try
        {
            using var searchResult =
                await _dataCedarService.SearchAsync(query);

            var stocks = new List<object>();

            if (!searchResult.RootElement.TryGetProperty(
                "data", out var data))
            {
                return Ok(stocks);
            }

            foreach (var item in data.EnumerateArray())
            {
                string assetClass =
                    item.GetProperty("asset_class").GetString() ?? "";

                string status =
                    item.GetProperty("status").GetString() ?? "";

                if (assetClass != "equity" || status != "active")
                    continue;

                string name =
                    item.GetProperty("name").GetString() ?? "";

                string symbol =
                    item.GetProperty("symbol").GetString() ?? "";

                string sid =
                    item.GetProperty("sid").GetString() ?? "";

                try
                {
                    using var bars =
                        await _dataCedarService.GetDailyBarsAsync(sid);

                    var barsData =
                        bars.RootElement.GetProperty("data");

                    if (barsData.GetArrayLength() == 0)
                        continue;

                    var latest = barsData[barsData.GetArrayLength() - 1];

                    stocks.Add(new
                    {
                        name,
                        symbol,
                        sid,
                        close = latest.GetProperty("close").GetDecimal(),
                        date = latest.GetProperty("exchange_date").GetString()
                    });
                }
                catch
                {
                    // Hoppa över aktier där kursdata inte kunde hämtas.
                }
            }

            return Ok(stocks);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
