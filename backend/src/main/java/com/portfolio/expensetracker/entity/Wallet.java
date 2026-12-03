package com.portfolio.expensetracker.entity;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "wallets")
public class Wallet {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "owner_id", nullable = false) private User owner;
    @Column(nullable = false, length = 80) private String name;
    @Column(name = "opening_balance", nullable = false, precision = 12, scale = 2) private BigDecimal openingBalance;
    @Column(name = "is_default", nullable = false) private boolean defaultWallet;
    protected Wallet() {}
    public Wallet(User owner, String name, BigDecimal openingBalance, boolean defaultWallet) {
        this.owner = owner; this.name = name; this.openingBalance = openingBalance; this.defaultWallet = defaultWallet;
    }
    public Long getId() { return id; }
    public String getName() { return name; }
    public BigDecimal getOpeningBalance() { return openingBalance; }
    public boolean isDefaultWallet() { return defaultWallet; }
}
