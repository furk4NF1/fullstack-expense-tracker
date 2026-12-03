package com.portfolio.expensetracker.repository;
import com.portfolio.expensetracker.entity.Wallet;
import com.portfolio.expensetracker.entity.User;
import org.springframework.data.jpa.repository.*;
import java.util.*;
public interface WalletRepository extends JpaRepository<Wallet, Long> {
    List<Wallet> findByOwner_IdOrderByIdAsc(Long ownerId);
    Optional<Wallet> findByIdAndOwner_Id(Long id, Long ownerId);
    Optional<Wallet> findByOwner_IdAndDefaultWalletTrue(Long ownerId);
    boolean existsByOwner_IdAndNameIgnoreCase(Long ownerId, String name);
    @Modifying @Query("update Wallet w set w.owner = :owner where w.owner.id = :oldOwner")
    void transferOwnership(Long oldOwner, User owner);
}
