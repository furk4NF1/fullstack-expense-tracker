package com.portfolio.expensetracker.service;
import com.portfolio.expensetracker.entity.*;
import com.portfolio.expensetracker.repository.*;
import com.portfolio.expensetracker.exception.*;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;

@Service
public class WalletService {
    private final WalletRepository wallets;
    private final ExpenseRepository expenses;
    private final EntityManager em;
    private final WalletTransferRepository transfers;
    public WalletService(WalletRepository wallets, ExpenseRepository expenses, EntityManager em, WalletTransferRepository transfers) {
        this.wallets = wallets; this.expenses = expenses; this.em = em; this.transfers = transfers;
    }
    public record Request(@NotBlank @Size(max=80) String name,
                          @NotNull @DecimalMin("0") @Digits(integer=10, fraction=2) BigDecimal openingBalance) {}
    public record Response(Long id, String name, boolean defaultWallet, BigDecimal openingBalance, BigDecimal balance) {}
    @Transactional(readOnly=true)
    public Wallet resolve(Long ownerId, Long walletId) {
        return (walletId == null ? wallets.findByOwner_IdAndDefaultWalletTrue(ownerId) : wallets.findByIdAndOwner_Id(walletId, ownerId))
            .orElseThrow(() -> new ResourceNotFoundException("Cüzdan bulunamadı."));
    }
    @Transactional(readOnly=true)
    public List<Response> list(Long ownerId) {
        var totals = new HashMap<Long, BigDecimal>();
        for (var e : expenses.findByCategory_Owner_IdOrderByExpenseDateDescIdDesc(ownerId))
            totals.merge(e.getWallet().getId(), e.getType() == TransactionType.INCOME ? e.getAmount() : e.getAmount().negate(), BigDecimal::add);
        for (var transfer : transfers.findByOwner_IdOrderByTransferDateDescIdDesc(ownerId)) {
            totals.merge(transfer.getSource().getId(), transfer.getAmount().negate(), BigDecimal::add);
            totals.merge(transfer.getDestination().getId(), transfer.getAmount(), BigDecimal::add);
        }
        return wallets.findByOwner_IdOrderByIdAsc(ownerId).stream().map(w -> new Response(w.getId(), w.getName(), w.isDefaultWallet(), w.getOpeningBalance(),
                w.getOpeningBalance().add(totals.getOrDefault(w.getId(), BigDecimal.ZERO)))).toList();
    }
    @Transactional
    public Response create(Long ownerId, Request request) {
        User user = em.find(User.class, ownerId, LockModeType.PESSIMISTIC_WRITE);
        if (user == null) throw new ResourceNotFoundException("Bu kayıt bulunamadı.");
        String name = request.name().trim();
        if (wallets.existsByOwner_IdAndNameIgnoreCase(ownerId, name)) throw new DuplicateResourceException("Bu isimde bir cüzdan zaten var.");
        Wallet w = wallets.save(new Wallet(user, name, request.openingBalance(), false));
        return new Response(w.getId(), w.getName(), false, w.getOpeningBalance(), w.getOpeningBalance());
    }
}
