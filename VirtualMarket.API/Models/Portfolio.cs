
using System.ComponentModel.DataAnnotations;

namespace VirtualMarket.API.Models;

public class Portfolio
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public decimal Balance { get; set; }

    [Required]
    [MaxLength(3)]
    public string Currency { get; set; } = "SEK";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User? User { get; set; }

    public ICollection<Holding> Holdings { get; set; } = new List<Holding>();

    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
