package com.portfolio.expensetracker.repository;
import com.portfolio.expensetracker.entity.WalletTransfer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface WalletTransferRepository extends JpaRepository<WalletTransfer, Long> {
    List<WalletTransfer> findByOwner_IdOrderByTransferDateDescIdDesc(Long ownerId);
    Optional<WalletTransfer> findByOwner_IdAndRequestId(Long ownerId, UUID requestId);
}
