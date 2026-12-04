package com.portfolio.expensetracker.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "wallet_transfers")
public class WalletTransfer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "owner_id") private User owner;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "source_wallet_id") private Wallet source;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "destination_wallet_id") private Wallet destination;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal amount;
    @Column(name = "transfer_date", nullable = false) private LocalDate transferDate;
    @Column(nullable = false, length = 200) private String description;
    @Column(name = "request_id", nullable = false) private UUID requestId;
    protected WalletTransfer() {}
    public WalletTransfer(User owner, Wallet source, Wallet destination, BigDecimal amount, LocalDate date, String description, UUID requestId) {
        this.owner = owner; this.source = source; this.destination = destination;
        this.amount = amount; this.transferDate = date; this.description = description; this.requestId = requestId;
    }
    public Long getId() { return id; }
    public Wallet getSource() { return source; }
    public Wallet getDestination() { return destination; }
    public BigDecimal getAmount() { return amount; }
    public LocalDate getTransferDate() { return transferDate; }
    public String getDescription() { return description; }
}
