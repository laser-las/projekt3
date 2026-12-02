
using System.ComponentModel.DataAnnotations;

namespace VirtualMarket.API.DTOs;

public class RegisterDto
{
    [Required]
    [MaxLength(50)]
    public string Username { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(100)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;

    [Range(1000, 10000000)]
    public decimal StartingCapital { get; set; } = 100000;
}
