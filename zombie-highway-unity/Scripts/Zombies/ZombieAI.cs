using UnityEngine;
using UnityEngine.AI;

public class ZombieAI : MonoBehaviour
{
    public float health = 100f;
    public float attackRange = 2.8f;
    public float attackDamage = 12f;
    public float attackCooldown = 1.4f;

    private Transform player;
    private NavMeshAgent agent;
    private float nextAttackTime;
    private bool isDead;

    void Start()
    {
        player = GameObject.FindGameObjectWithTag("Player")?.transform;
        agent = GetComponent<NavMeshAgent>();
        if (agent != null && player != null)
            agent.SetDestination(player.position);
    }

    void Update()
    {
        if (isDead || player == null) return;

        float distance = Vector3.Distance(transform.position, player.position);

        if (distance > attackRange)
        {
            if (agent != null)
            {
                agent.isStopped = false;
                agent.SetDestination(player.position);
            }
        }
        else
        {
            if (agent != null) agent.isStopped = true;
            TryAttack();
        }
    }

    void TryAttack()
    {
        if (Time.time >= nextAttackTime)
        {
            nextAttackTime = Time.time + attackCooldown;
            var carHealth = player.GetComponent<CarHealth>();
            if (carHealth != null)
                carHealth.TakeDamage(attackDamage);
        }
    }

    public void TakeDamage(float amount)
    {
        if (isDead) return;
        health -= amount;
        if (health <= 0) Die();
    }

    void Die()
    {
        isDead = true;
        if (agent != null) agent.enabled = false;
        Destroy(gameObject, 1.5f);
        GameManager.Instance?.OnZombieKilled();
    }
}
