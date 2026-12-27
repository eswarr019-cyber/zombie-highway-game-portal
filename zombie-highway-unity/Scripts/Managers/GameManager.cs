using UnityEngine;
using UnityEngine.UI;
using System.Collections;

public class GameManager : MonoBehaviour
{
    public static GameManager Instance;

    [Header("UI")]
    public Text fuelText;
    public Text scoreText;
    public Text waveText;
    public Text healthText;
    public GameObject gameOverPanel;
    public Text gameOverText;

    [Header("Spawning")]
    public GameObject zombiePrefab;
    public GameObject fuelPrefab;
    public Transform[] spawnPoints;
    public float spawnInterval = 3f;
    public int maxZombies = 30;

    public float fuel = 100f;
    public int score;
    private int zombiesKilled;
    private int currentWave = 1;
    private bool isGameOver;

    void Awake()
    {
        if (Instance == null) Instance = this;
        else Destroy(gameObject);
    }

    void Start()
    {
        UpdateUI();
        StartCoroutine(SpawnLoop());
        if (gameOverPanel) gameOverPanel.SetActive(false);
    }

    void Update()
    {
        if (isGameOver) return;

        // Drain fuel while moving
        var car = FindObjectOfType<CarController>();
        if (car != null && car.GetComponent<Rigidbody>().velocity.magnitude > 2f)
        {
            fuel -= Time.deltaTime * 1.2f;
            if (fuel <= 0)
            {
                fuel = 0;
                GameOver("Out of fuel!");
            }
        }

        UpdateUI();
    }

    public void AddFuel(float amount)
    {
        fuel = Mathf.Clamp(fuel + amount, 0, 100);
    }

    public void OnZombieKilled()
    {
        zombiesKilled++;
        score += 10 * currentWave;
        if (zombiesKilled % 15 == 0)
        {
            currentWave++;
            spawnInterval = Mathf.Max(0.6f, spawnInterval - 0.25f);
        }
    }

    public void GameOver(string reason)
    {
        if (isGameOver) return;
        isGameOver = true;
        Time.timeScale = 0;
        if (gameOverPanel) gameOverPanel.SetActive(true);
        if (gameOverText) gameOverText.text = reason + "\nScore: " + score;
        Debug.Log(reason);
    }

    IEnumerator SpawnLoop()
    {
        while (!isGameOver)
        {
            if (spawnPoints.Length > 0)
            {
                Transform point = spawnPoints[Random.Range(0, spawnPoints.Length)];

                if (GameObject.FindGameObjectsWithTag("Zombie").Length < maxZombies)
                    Instantiate(zombiePrefab, point.position, Quaternion.identity);

                // Occasional fuel drop
                if (Random.value < 0.3f && fuelPrefab != null)
                    Instantiate(fuelPrefab, point.position + Vector3.right * Random.Range(-5f, 5f), Quaternion.identity);
            }
            yield return new WaitForSeconds(spawnInterval);
        }
    }

    void UpdateUI()
    {
        if (fuelText) fuelText.text = $"Fuel: {Mathf.RoundToInt(fuel)}";
        if (scoreText) scoreText.text = $"Score: {score}";
        if (waveText) waveText.text = $"Wave: {currentWave}";

        var health = FindObjectOfType<CarHealth>();
        if (healthText && health)
            healthText.text = $"HP: {Mathf.RoundToInt(health.currentHealth)}";
    }
}
