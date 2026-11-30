
using System.ComponentModel.DataAnnotations;

namespace VirtualMarket.API.Models;

public class Asset
{
    public int Id { get; set; }

    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Symbol { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Type { get; set; } = string.Empty;

    public ICollection<Holding> Holdings { get; set; } = new List<Holding>();

    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
