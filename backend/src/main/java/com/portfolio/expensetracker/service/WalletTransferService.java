package com.portfolio.expensetracker.service;

import com.portfolio.expensetracker.entity.*;
import com.portfolio.expensetracker.repository.*;
import com.portfolio.expensetracker.exception.*;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class WalletTransferService {
    private final WalletTransferRepository transfers;
    private final WalletService wallets;
    private final EntityManager em;
    public WalletTransferService(WalletTransferRepository transfers, WalletService wallets, EntityManager em) {
        this.transfers = transfers; this.wallets = wallets; this.em = em;
    }
    public record Request(@NotNull Long sourceWalletId, @NotNull Long destinationWalletId,
                          @NotNull @DecimalMin("0.01") @Digits(integer=10, fraction=2) BigDecimal amount,
                          @NotNull LocalDate transferDate, @NotNull @Size(max=200) String description,
                          @NotNull UUID requestId) {}
    public record Response(Long id, Long sourceWalletId, String sourceWalletName, boolean sourceDefault,
                           Long destinationWalletId, String destinationWalletName, boolean destinationDefault,
                           BigDecimal amount, LocalDate transferDate, String description) {}
    private Response response(WalletTransfer transfer) {
        Wallet s = transfer.getSource(), d = transfer.getDestination();
        return new Response(transfer.getId(), s.getId(), s.getName(), s.isDefaultWallet(), d.getId(), d.getName(), d.isDefaultWallet(),
                transfer.getAmount(), transfer.getTransferDate(), transfer.getDescription());
    }
    @Transactional(readOnly=true)
    public List<Response> list(Long ownerId) {
        return transfers.findByOwner_IdOrderByTransferDateDescIdDesc(ownerId).stream().map(this::response).toList();
    }
    @Transactional
    public Response create(Long ownerId, Request request) {
        if (request.sourceWalletId().equals(request.destinationWalletId()))
            throw new IllegalArgumentException("İki farklı cüzdan seçmelisin.");
        if (request.transferDate().getYear() < 1900 || request.transferDate().getYear() > 9999)
            throw new IllegalArgumentException("Transfer tarihi 1900–9999 yılları arasında olmalı.");
        // Serialize retries per user so a retried request cannot create a second transfer.
        User owner = em.find(User.class, ownerId, LockModeType.PESSIMISTIC_WRITE);
        if (owner == null) throw new ResourceNotFoundException("Hesap bulunamadı.");
        Wallet source = wallets.resolve(ownerId, request.sourceWalletId());
        Wallet destination = wallets.resolve(ownerId, request.destinationWalletId());
        var existing = transfers.findByOwner_IdAndRequestId(ownerId, request.requestId());
        if (existing.isPresent()) {
            var t = existing.get();
            if (!t.getSource().getId().equals(source.getId()) || !t.getDestination().getId().equals(destination.getId())
                || t.getAmount().compareTo(request.amount()) != 0 || !t.getTransferDate().equals(request.transferDate())
                || !t.getDescription().equals(request.description().trim()))
                throw new DuplicateResourceException("Bu transfer isteği farklı bilgilerle zaten kullanılmış.");
            return response(t);
        }
        return response(transfers.save(new WalletTransfer(owner, source, destination, request.amount(),
                request.transferDate(), request.description().trim(), request.requestId())));
    }
}
