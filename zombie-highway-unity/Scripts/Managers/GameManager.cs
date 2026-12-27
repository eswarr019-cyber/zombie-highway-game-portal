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

    [Header("Spawning")]
    public GameObject zombiePrefab;
    public Transform[] spawnPoints;
    public float spawnInterval = 3f;
    public int maxZombies = 30;

    private float fuel = 100f;
    private int score;
    private int zombiesKilled;
    private int currentWave = 1;

    void Awake()
    {
        if (Instance == null) Instance = this;
        else Destroy(gameObject);
    }

    void Start()
    {
        UpdateUI();
        StartCoroutine(SpawnLoop());
    }

    void Update()
    {
        // Drain fuel slowly while driving (optional)
        // fuel -= Time.deltaTime * 0.5f;
        // if (fuel <= 0) GameOver();
        UpdateUI();
    }

    public void AddFuel(float amount)
    {
        fuel = Mathf.Clamp(fuel + amount, 0, 100);
    }

    public void OnZombieKilled()
    {
        zombiesKilled++;
        score += 10;
        if (zombiesKilled % 10 == 0)
        {
            currentWave++;
            spawnInterval = Mathf.Max(0.8f, spawnInterval - 0.2f);
        }
    }

    IEnumerator SpawnLoop()
    {
        while (true)
        {
            if (GameObject.FindGameObjectsWithTag("Zombie").Length < maxZombies && spawnPoints.Length > 0)
            {
                Transform point = spawnPoints[Random.Range(0, spawnPoints.Length)];
                Instantiate(zombiePrefab, point.position, Quaternion.identity);
            }
            yield return new WaitForSeconds(spawnInterval);
        }
    }

    void UpdateUI()
    {
        if (fuelText) fuelText.text = $"Fuel: {Mathf.RoundToInt(fuel)}";
        if (scoreText) scoreText.text = $"Score: {score}";
        if (waveText) waveText.text = $"Wave: {currentWave}";
    }

    void GameOver()
    {
        Debug.Log("Out of fuel! Game Over");
        // Load game over scene or show panel
        Time.timeScale = 0;
    }
}
