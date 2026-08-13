from rest_framework import serializers
from .models import Wallet, Escrow, Transaction, PlatformWallet, CommissionTransaction

class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ['id', 'amount', 'transaction_type', 'description', 'created_at']


class EscrowSerializer(serializers.ModelSerializer):
    contract_title = serializers.CharField(source='contract.title', read_only=True)
    business_username = serializers.CharField(source='business.username', read_only=True)
    creator_username = serializers.CharField(source='creator.username', read_only=True)

    class Meta:
        model = Escrow
        fields = [
            'id', 'contract', 'contract_title', 'business', 'business_username', 
            'creator', 'creator_username', 'amount', 'status', 'created_at', 'updated_at'
        ]


class WalletSerializer(serializers.ModelSerializer):
    transactions = serializers.SerializerMethodField()
    username = serializers.CharField(source='user.username', read_only=True)
    role = serializers.CharField(source='user.role.name', read_only=True, default='')

    class Meta:
        model = Wallet
        fields = ['id', 'username', 'role', 'balance', 'transactions', 'created_at', 'updated_at']

    def get_transactions(self, obj):
        # Order transactions newest first
        txs = obj.transactions.all().order_by('-created_at')
        return TransactionSerializer(txs, many=True).data


class PlatformWalletSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformWallet
        fields = ['id', 'balance', 'created_at', 'updated_at']


class CommissionTransactionSerializer(serializers.ModelSerializer):
    contract_title = serializers.CharField(source='contract.title', read_only=True)

    class Meta:
        model = CommissionTransaction
        fields = ['id', 'escrow', 'contract', 'contract_title', 'amount', 'commission_rate', 'created_at']
