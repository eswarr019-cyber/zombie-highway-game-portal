using UnityEngine;

public class UpgradeSystem : MonoBehaviour
{
    public static UpgradeSystem Instance;

    [Header("Upgrade Costs")]
    public int speedUpgradeCost = 50;
    public int damageUpgradeCost = 40;
    public int armorUpgradeCost = 60;

    public int speedLevel = 1;
    public int damageLevel = 1;
    public int armorLevel = 1;

    private CarController car;
    private Bullet bulletTemplate;

    void Awake()
    {
        if (Instance == null) Instance = this;
        else Destroy(gameObject);
    }

    void Start()
    {
        car = FindObjectOfType<CarController>();
    }

    public bool TryUpgradeSpeed()
    {
        if (GameManager.Instance == null || GameManager.Instance.score < speedUpgradeCost) return false;
        GameManager.Instance.score -= speedUpgradeCost;
        speedLevel++;
        if (car != null) car.maxSpeed += 3f;
        speedUpgradeCost = Mathf.RoundToInt(speedUpgradeCost * 1.5f);
        return true;
    }

    public bool TryUpgradeDamage()
    {
        if (GameManager.Instance == null || GameManager.Instance.score < damageUpgradeCost) return false;
        GameManager.Instance.score -= damageUpgradeCost;
        damageLevel++;
        // Damage is applied per bullet; increase in GameManager or via multiplier
        damageUpgradeCost = Mathf.RoundToInt(damageUpgradeCost * 1.4f);
        return true;
    }

    public bool TryUpgradeArmor()
    {
        if (GameManager.Instance == null || GameManager.Instance.score < armorUpgradeCost) return false;
        GameManager.Instance.score -= armorUpgradeCost;
        armorLevel++;
        var health = FindObjectOfType<CarHealth>();
        if (health != null) health.maxHealth += 25f;
        armorUpgradeCost = Mathf.RoundToInt(armorUpgradeCost * 1.6f);
        return true;
    }
}
